import pg from 'pg'
import {readFile} from 'node:fs/promises'
import {configuredVerifier} from './identity.mts'
import {stagingServer} from './staging.mts'
if(!process.env.TLS_CERT_FILE || !process.env.TLS_KEY_FILE) throw Error('A certificate and key are required')
if(!process.env.DATABASE_URL) throw Error('Set DATABASE_URL for the local test database')
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:2000,statement_timeout:3000})
pool.on('error',()=>console.error('Database connection lost'))
const server=await stagingServer(pool,configuredVerifier(),{
  cert:await readFile(process.env.TLS_CERT_FILE),key:await readFile(process.env.TLS_KEY_FILE)
},event=>console.log(JSON.stringify(event)))
server.listen(3100,'127.0.0.1')
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>void pool.end()))
