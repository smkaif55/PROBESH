import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {scoped,checkRuntime} from './scope.mts'

export async function prepareDemo(db:PGlite){
  for(const file of ['001','002','003','004','005','006','007'])
    await db.exec(await readFile(new URL(file+'.sql',import.meta.url),'utf8'))
  // Only the disposable in-memory server can redeem local tickets.
  await db.exec('CREATE ROLE demo_api NOLOGIN; GRANT probesh_api TO demo_api; GRANT SELECT, DELETE ON login_tickets TO demo_api')
  await db.transaction(async tx=>{
    await tx.exec('SET LOCAL ROLE demo_api')
    if((await tx.query<{safe:boolean}>(checkRuntime)).rows[0]?.safe!==true) throw Error('Demo role check failed')
  })
  return (sql:string,args:unknown[])=>db.transaction(async tx=>{
    await tx.exec('SET LOCAL ROLE demo_api')
    return scoped((q,a)=>tx.query(q,a),sql,args)
  })
}
