import pg from 'pg'
import {checkCleanup,cleanup} from './cleanup.mts'
if(!process.env.CLEANUP_DATABASE_URL) throw Error('Set CLEANUP_DATABASE_URL')
const pool=new pg.Pool({connectionString:process.env.CLEANUP_DATABASE_URL,max:1,connectionTimeoutMillis:3000,statement_timeout:5000})
try {
  if((await pool.query(checkCleanup)).rows[0]?.safe!==true)
    throw Error('Refusing privileged or unmigrated cleanup connection')
  await cleanup(sql=>pool.query(sql))
}
finally { await pool.end() }
