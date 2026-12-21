import pg from 'pg'
import {api} from './api.mts'
import {configuredVerifier} from './identity.mts'
if(!process.env.DATABASE_URL) throw Error('Set DATABASE_URL for the local test database')
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:2000,statement_timeout:3000})
pool.on('error',()=>console.error('Database connection lost'))
api((sql,args)=>pool.query(sql,args),configuredVerifier()).listen(3100,'127.0.0.1')
