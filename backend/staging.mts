import type {Pool} from 'pg'
import {api} from './api.mts'
import type {verifier} from './identity.mts'
import {checkRuntime,scoped} from './scope.mts'

export async function stagingServer(pool:Pool,verify:ReturnType<typeof verifier>,
  tls:{cert:Buffer,key:Buffer},audit?:Parameters<typeof api>[2]){
  if(!tls?.cert?.length || !tls?.key?.length) throw Error('TLS required')
  if((await pool.query(checkRuntime)).rows[0]?.safe!==true)
    throw Error('Refusing privileged or unmigrated database connection')
  return api(async(sql,args)=>{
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
  },verify,audit,tls)
}
