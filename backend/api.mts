import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {limiter} from './limits.mts'
import {readFile} from 'node:fs/promises'
import type {verifier} from './identity.mts'

type Query = (sql:string, args:unknown[]) => Promise<{rows:unknown[]}>
export const digest = (token:string) => createHash('sha256').update(token).digest('hex')
const owner = 'SELECT student_id FROM sessions WHERE digest=$1 AND expires_at>now()'

export function api(query:Query, identity:'demo'|ReturnType<typeof verifier>) {
  const traffic=limiter(120), attempts=limiter(5)
  return createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192}, async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    res.setHeader('X-Content-Type-Options','nosniff')
    function reply(status:number,data:unknown) {
      res.statusCode=status
      res.end(JSON.stringify(data))
    }
    try {
      const ip=req.socket.remoteAddress ?? 'unknown'
      const login=req.url==='/api/v1/login'
      const logout=req.url==='/api/v1/logout'
      const retry=traffic(ip) || (login && attempts(ip))
      if(retry){
        res.setHeader('Retry-After',retry)
        return reply(429,{error:'rate_limited'})
      }
      const origin='http://127.0.0.1:'+req.socket.localPort
      if(req.headers.host!==origin.slice(7) ||
         (req.headers.origin!==undefined && req.headers.origin!==origin))
        return reply(403,{error:'origin'})
      if(identity==='demo' && req.method==='GET' && req.url &&
         ['/','/index.html','/catalogue.js','/demo.js','/profile.js','/match.js'].includes(req.url)){
        const file=req.url==='/'?'/index.html':req.url
        res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8')
        res.setHeader('Content-Security-Policy',"frame-ancestors 'none'")
        return res.end(await readFile(new URL('../public'+file,import.meta.url)))
      }
      if(req.url==='/api/v1/health' && req.method==='GET') return reply(200,{alive:true})
      const bearer = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '')?.[1]
      const cookie=/(?:^|; *)probesh=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie??'')?.[1]
      const attrs='; HttpOnly; SameSite=Strict; Path=/api/v1; Max-Age='
      if(login || logout || (cookie && req.method!=='GET')){
        if(req.headers.origin!==origin || req.headers['x-probesh']!=='1') return reply(403,{error:'csrf'})
      }
      if(login){
        if(req.method!=='POST') return reply(405,{error:'method'})
        if(identity!=='demo'){
          const jwt=/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(req.headers.authorization??'')?.[1]
          const user=jwt && await identity(jwt)
          if(!user) return reply(401,{error:'unauthorized'})
          const fresh=randomBytes(32).toString('hex')
          const ttl=Math.min(1800,user.expires-Math.ceil(Date.now()/1000))
          if(ttl<1) return reply(401,{error:'unauthorized'})
          const {rows}=await query(`WITH claimed AS (
            INSERT INTO redeemed_tokens VALUES ($1,to_timestamp($2))
            ON CONFLICT DO NOTHING RETURNING 1
          ) INSERT INTO sessions SELECT $3,i.student_id,least(now()+interval '30 minutes',to_timestamp($2))
            FROM identities i CROSS JOIN claimed WHERE i.issuer=$4 AND i.subject=$5
            AND to_timestamp($2)>now() RETURNING 1`,
            [digest(JSON.stringify([user.issuer,user.id])),user.expires,digest(fresh),user.issuer,user.subject])
          if(!rows.length) return reply(401,{error:'unauthorized'})
          res.setHeader('Set-Cookie','probesh='+fresh+attrs+ttl)
          return reply(200,{authenticated:true})
        }
        if(!bearer) return reply(401,{error:'unauthorized'})
        const fresh=randomBytes(32).toString('hex')
        const {rows}=await query(`WITH claimed AS (
          DELETE FROM login_tickets WHERE digest=$1 AND expires_at>now() RETURNING student_id
        ) INSERT INTO sessions SELECT $2,student_id,now()+interval '30 minutes'
          FROM claimed RETURNING 1`,[digest(bearer),digest(fresh)])
        if(!rows.length) return reply(401,{error:'unauthorized'})
        res.setHeader('Set-Cookie','probesh='+fresh+attrs+'1800')
        return reply(200,{authenticated:true})
      }
      if(!logout && req.url!=='/api/v1/me/profile') return reply(404,{error:'not_found'})
      const token = cookie ?? bearer
      if(!token) return reply(401,{error:'unauthorized'})
      const key=digest(token)
      if(logout){
        if(req.method!=='POST') return reply(405,{error:'method'})
        await query('DELETE FROM sessions WHERE digest=$1',[key])
        res.setHeader('Set-Cookie','probesh='+attrs+'0')
        return reply(200,{authenticated:false})
      }
      if(req.method==='GET'){
        const {rows}=await query('SELECT p.ssc,p.hsc,p.math FROM ('+owner+') s LEFT JOIN profiles p USING(student_id)',[key])
        return rows.length ? reply(200,rows[0]) : reply(401,{error:'unauthorized'})
      }
      if(req.method!=='PUT') return reply(405,{error:'method'})
      if(req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415,{error:'json_required'})
      let body=''
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>512) return reply(413,{error:'too_large'})
        body+=chunk.toString('latin1')
      }
      let data
      try { data=JSON.parse(body) } catch { return reply(400,{error:'invalid_json'}) }
      if(!data || !['hsc,ssc','hsc,math,ssc'].includes(Object.keys(data).sort().join(',')) ||
         (data.math!=null && (!Number.isInteger(data.math)||data.math<0||data.math>500)) ||
         ![data.ssc,data.hsc].every(v=>Number.isInteger(v)&&v>=0&&v<=500))
        return reply(400,{error:'invalid_grades'})
      const {rows}=await query(`INSERT INTO profiles(student_id,ssc,hsc,math)
        SELECT student_id,$2,$3,$4 FROM sessions WHERE digest=$1 AND expires_at>now()
        ON CONFLICT(student_id) DO UPDATE SET ssc=excluded.ssc,hsc=excluded.hsc,math=excluded.math
        RETURNING ssc,hsc,math`,[key,data.ssc,data.hsc,data.math??null])
      return rows.length ? reply(200,rows[0]) : reply(401,{error:'unauthorized'})
    } catch { reply(503,{error:'unavailable'}) }
  })
}
