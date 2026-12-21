import {PGlite} from '@electric-sql/pglite'
import {randomBytes,randomUUID} from 'node:crypto'
import {prepareDemo} from './local-db.mts'
import {api,digest} from './api.mts'
import {execFile} from 'node:child_process'

const url='http://127.0.0.1:3100/'
function openDemo(){
  console.log('Open '+url)
  if(process.platform==='win32' && process.argv.includes('--open')){
    execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Start-Process -FilePath 'http://127.0.0.1:3100/'"],{windowsHide:true},error=>{
      if(error) console.log('Open the address above in your browser.')
    })
  }
}

const db=new PGlite()
const query=await prepareDemo(db)
const id=randomUUID()
await db.query('INSERT INTO students VALUES ($1)',[id])
async function issue(){
  const ticket=randomBytes(32).toString('hex')
  await db.query("INSERT INTO login_tickets VALUES ($1,$2,now()+interval '5 minutes')",[digest(ticket),id])
  console.log('Single-use ticket (5 minutes):',ticket)
}
const server=api(query,'demo')
server.once('error',async (error:NodeJS.ErrnoException)=>{
  await db.close()
  if(error.code==='EADDRINUSE'){
    try{
      const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2500)})
      if(response.ok && (await response.text()).includes('<title>PROBESH · Admissions</title>')){
        console.log('PROBESH is already running. Press Enter in its original window for a new ticket.')
        openDemo()
        return
      }
    }catch{}
    console.error('Port 3100 is busy. No other process was stopped. Open public/index.html for the offline catalogue.')
  }else console.error('Could not start PROBESH:',error.code)
  process.exitCode=1
})
server.listen(3100,'127.0.0.1',async()=>{
  console.log('Keep this window open. Press Enter for a fresh ticket or Ctrl+C to stop.')
  await issue()
  process.stdin.on('data',issue)
  openDemo()
})
