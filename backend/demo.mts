import {PGlite} from '@electric-sql/pglite'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {api,digest} from './api.mts'

const db=new PGlite()
  for(const file of ['001.sql','002.sql','003.sql','004.sql','005.sql']){
  await db.exec(await readFile(new URL(file,import.meta.url),'utf8'))
}
const id=randomUUID()
await db.query('INSERT INTO students VALUES ($1)',[id])
async function issue(){
  const ticket=randomBytes(32).toString('hex')
  await db.query("INSERT INTO login_tickets VALUES ($1,$2,now()+interval '5 minutes')",[digest(ticket),id])
  console.log('Single-use ticket (5 minutes):',ticket)
}
api((sql,args)=>db.query(sql,args),'demo').listen(3100,'127.0.0.1',async()=>{
  console.log('Open http://127.0.0.1:3100/ • Press Enter here for a fresh demo ticket.')
  await issue()
  process.stdin.on('data',issue)
})
