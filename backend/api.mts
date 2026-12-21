import {createServer} from 'node:http'
import {createHash} from 'node:crypto'

type Query = (sql:string, args:unknown[]) => Promise<{rows:unknown[]}>
export const digest = (token:string) => createHash('sha256').update(token).digest('hex')
const owner = 'SELECT student_id FROM sessions WHERE digest=$1 AND expires_at>now()'

export function api(query:Query) {
  return createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192}, async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    res.setHeader('X-Content-Type-Options','nosniff')
    function reply(status:number,data:unknown) {
      res.statusCode=status
      res.end(JSON.stringify(data))
    }
    try {
      if(req.url==='/api/v1/health' && req.method==='GET') return reply(200,{alive:true})
      if(req.url!=='/api/v1/me/profile') return reply(404,{error:'not_found'})
      const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '')?.[1]
      if(!token) return reply(401,{error:'unauthorized'})
      const key=digest(token)
      if(req.method==='GET'){
        const {rows}=await query('SELECT p.ssc,p.hsc FROM ('+owner+') s LEFT JOIN profiles p USING(student_id)',[key])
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
      if(!data || Object.keys(data).sort().join(',')!=='hsc,ssc' ||
         ![data.ssc,data.hsc].every(v=>Number.isInteger(v)&&v>=0&&v<=500))
        return reply(400,{error:'invalid_grades'})
      const {rows}=await query(`INSERT INTO profiles(student_id,ssc,hsc)
        SELECT student_id,$2,$3 FROM sessions WHERE digest=$1 AND expires_at>now()
        ON CONFLICT(student_id) DO UPDATE SET ssc=excluded.ssc,hsc=excluded.hsc
        RETURNING ssc,hsc`,[key,data.ssc,data.hsc])
      return rows.length ? reply(200,rows[0]) : reply(401,{error:'unauthorized'})
    } catch { reply(503,{error:'unavailable'}) }
  })
}
