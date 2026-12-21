import {PGlite} from '@electric-sql/pglite'
import {randomBytes,randomUUID} from 'node:crypto'
import {prepareDemo} from './local-db.mts'
import {api,digest} from './api.mts'

const db=new PGlite()
const query=await prepareDemo(db)
const id=randomUUID()
await db.query('INSERT INTO students VALUES ($1)',[id])
async function issue(){
  const ticket=randomBytes(32).toString('hex')
  await db.query("INSERT INTO login_tickets VALUES ($1,$2,now()+interval '5 minutes')",[digest(ticket),id])
  console.log('Single-use ticket (5 minutes):',ticket)
}
api(query,'demo').listen(3100,'127.0.0.1',async()=>{
  console.log('Open http://127.0.0.1:3100/ • Press Enter here for a fresh demo ticket.')
  await issue()
  process.stdin.on('data',issue)
})
