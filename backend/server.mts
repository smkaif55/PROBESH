import pg from 'pg'
import {api} from './api.mts'
import {configuredVerifier} from './identity.mts'
import {checkRuntime,scoped} from './scope.mts'
if(!process.env.DATABASE_URL) throw Error('Set DATABASE_URL for the local test database')
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:2000,statement_timeout:3000})
pool.on('error',()=>console.error('Database connection lost'))
const verify=configuredVerifier()
if((await pool.query(checkRuntime)).rows[0]?.safe!==true){
  await pool.end()
  throw Error('Refusing privileged or unmigrated database connection')
}
const server=api(async(sql,args)=>{
  const client=await pool.connect()
  let discard=false
  try {
    await client.query('BEGIN')
    const result=await scoped((query,params)=>client.query(query,params),sql,args)
    await client.query('COMMIT')
    return result
  }catch(error){
    try{await client.query('ROLLBACK')}catch{discard=true}
    throw error
  }finally{client.release(discard)}
},verify,event=>console.log(JSON.stringify(event)))
server.listen(3100,'127.0.0.1')
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>void pool.end()))
