import {createServer,type RequestListener} from 'node:http'
import {createServer as createSecureServer} from 'node:https'
import {createHash,randomBytes} from 'node:crypto'
import {limiter} from './limits.mts'
import {readFile} from 'node:fs/promises'
import type {verifier} from './identity.mts'

type Query = (sql:string, args:unknown[]) => Promise<{rows:unknown[]}>
export const digest = (token:string) => createHash('sha256').update(token).digest('hex')
const owner = 'SELECT student_id,expires_at FROM sessions WHERE digest=$1 AND expires_at>now()'

type Audit=(event:{route:string,status:number,elapsedMs:number})=>void
export function api(run:Query, identity:'demo'|ReturnType<typeof verifier>, audit?:Audit, tls?:{key:Buffer,cert:Buffer}) {
  if(tls && identity==='demo') throw Error('Staging requires a managed verifier')
  const traffic=limiter(120), attempts=limiter(5)
  let inflight=0
  const query:Query=async(sql,args)=>{
    if(inflight>=32) throw Error('busy')
    inflight++
    try{return await run(sql,args)}finally{inflight--}
  }
  const options={requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192,
    connectionsCheckingInterval:1000,keepAliveTimeout:3000}
  const handle:RequestListener=async (req,res)=>{
    const start=performance.now()
    const route=['/api/v1/health','/api/v1/login','/api/v1/logout','/api/v1/me/profile','/api/v1/me/plan'].includes(req.url??'')?req.url!:'other'
    if(audit) res.once('finish',()=>audit({route,status:res.statusCode,elapsedMs:Math.round(performance.now()-start)}))
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Cross-Origin-Opener-Policy','same-origin')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()')
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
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
      const host='127.0.0.1:'+req.socket.localPort
      const origin=(tls?'https://':'http://')+host
      if(req.headers.host!==host || req.headers['sec-fetch-site']==='cross-site' ||
         (req.headers.origin!==undefined && req.headers.origin!==origin))
        return reply(403,{error:'origin'})
      if(req.headers['content-encoding']) return reply(415,{error:'encoding'})
      if(Number(req.headers['content-length'])>512 || (req.method!=='PUT' &&
          (Number(req.headers['content-length'])>0 || req.headers['transfer-encoding']))){
        res.setHeader('Connection','close')
        return reply(413,{error:'too_large'})
      }
      if(identity==='demo' && req.method==='GET' && req.url &&
         ['/','/index.html','/catalogue.js','/demo.js','/profile.js','/match.js','/style.css','/gate.svg','/campus.svg','/app.webmanifest','/sw.js','/planner.js','/dates.js','/gate192.png','/gate512.png','/manrope.woff2','/hind.woff2','/cormorant.woff2'].includes(req.url)){
        const file=req.url==='/'?'/index.html':req.url
        const mime:Record<string,string>={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'}
        res.setHeader('Content-Type',mime[file.split('.').pop()!])
        res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; connect-src 'self'")
        return res.end(await readFile(new URL('../public'+file,import.meta.url)))
      }
      if(req.url==='/api/v1/health' && req.method==='GET') return reply(200,{alive:true})
      const bearer = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '')?.[1]
      const cookiePattern=tls?/(?:^|; *)__Host-probesh=([a-f0-9]{64})(?:;|$)/:/(?:^|; *)probesh=([a-f0-9]{64})(?:;|$)/
      const cookie=cookiePattern.exec(req.headers.cookie??'')?.[1]
      const cookieName=tls?'__Host-probesh=':'probesh='
      const attrs=tls?'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=':'; HttpOnly; SameSite=Strict; Path=/api/v1; Max-Age='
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
          res.setHeader('Set-Cookie',cookieName+fresh+attrs+ttl)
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
      const plan=req.url==='/api/v1/me/plan'
      if(!logout && !plan && req.url!=='/api/v1/me/profile') return reply(404,{error:'not_found'})
      const token = cookie ?? (tls?undefined:bearer)
      if(!token) return reply(401,{error:'unauthorized'})
      const key=digest(token)
      if(logout){
        if(req.method!=='POST') return reply(405,{error:'method'})
        await query('DELETE FROM sessions WHERE digest=$1',[key])
        res.setHeader('Set-Cookie',cookieName+attrs+'0')
        return reply(200,{authenticated:false})
      }
      if(req.method==='GET'){
        if(plan){
          const {rows}=await query('SELECT programme,saved,tasks,lead,revision FROM ('+owner+') s LEFT JOIN plans USING(student_id) ORDER BY programme',[key])
          return rows.length ? reply(200,rows.filter(row=>(row as {programme:string}).programme)) : reply(401,{error:'unauthorized'})
        }
        const {rows}=await query('SELECT p.ssc,p.hsc,p.math,floor(extract(epoch from expires_at-now()))::int AS ttl FROM ('+owner+') s LEFT JOIN profiles p USING(student_id)',[key])
        if(!rows.length) return reply(401,{error:'unauthorized'})
        const {ttl,...profile}=rows[0] as {ttl:number}
        res.setHeader('X-Session-Seconds',Math.max(0,ttl))
        return reply(200,profile)
      }
      if(req.method!=='PUT') return reply(405,{error:'method'})
      if(req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415,{error:'json_required'})
      let body=''
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>512){res.setHeader('Connection','close');return reply(413,{error:'too_large'})}
        body+=chunk.toString('utf8')
      }
      let data
      try { data=JSON.parse(body) } catch { return reply(400,{error:'invalid_json'}) }
      if(plan){
        if(!data || Object.keys(data).sort().join(',')!=='lead,programme,revision,saved,tasks' ||
          !['delta-cs','river-econ','river-lit'].includes(data.programme) || typeof data.saved!=='boolean' ||
          !Number.isInteger(data.tasks)||data.tasks<0||data.tasks>7||![-1,0,1,5,10].includes(data.lead)||
          !Number.isInteger(data.revision)||data.revision<0||data.revision>2147483646)
          return reply(400,{error:'invalid_plan'})
        const {rows}=await query(`WITH current_owner AS (${owner}), changed AS (
          INSERT INTO plans(student_id,programme,saved,tasks,lead)
          SELECT student_id,$2,$3,$4,$5 FROM current_owner WHERE $6::int=0 OR EXISTS
            (SELECT 1 FROM plans p WHERE p.student_id=current_owner.student_id AND p.programme=$2)
          ON CONFLICT(student_id,programme) DO UPDATE SET saved=excluded.saved,tasks=excluded.tasks,
            lead=excluded.lead,revision=plans.revision+1 WHERE plans.revision=$6
          RETURNING programme,saved,tasks,lead,revision
        ) SELECT changed.* FROM current_owner LEFT JOIN changed ON true`,
          [key,data.programme,data.saved,data.tasks,data.lead,data.revision])
        if(!rows.length) return reply(401,{error:'unauthorized'})
        return (rows[0] as {programme:string}).programme ? reply(200,rows[0]) : reply(409,{error:'stale'})
      }
      if(!data || !['hsc,ssc','hsc,math,ssc'].includes(Object.keys(data).sort().join(',')) ||
         Object.keys(data).some(key=>!['hsc','ssc','math'].includes(key)) ||
         (data.math!=null && (!Number.isInteger(data.math)||data.math<0||data.math>500)) ||
         ![data.ssc,data.hsc].every(v=>Number.isInteger(v)&&v>=0&&v<=500))
        return reply(400,{error:'invalid_grades'})
      const {rows}=await query(`INSERT INTO profiles(student_id,ssc,hsc,math)
        SELECT student_id,$2,$3,$4 FROM sessions WHERE digest=$1 AND expires_at>now()
        ON CONFLICT(student_id) DO UPDATE SET ssc=excluded.ssc,hsc=excluded.hsc,math=excluded.math
        RETURNING ssc,hsc,math`,[key,data.ssc,data.hsc,data.math??null])
      return rows.length ? reply(200,rows[0]) : reply(401,{error:'unauthorized'})
    } catch { reply(503,{error:'unavailable'}) }
  }
  const server=tls?createSecureServer({...options,...tls,minVersion:'TLSv1.2',handshakeTimeout:5000},handle):createServer(options,handle)
  server.maxConnections=128
  server.maxRequestsPerSocket=100
  server.setTimeout(12000)
  return server
}
