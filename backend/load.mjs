// Only targets the disposable loopback server created here. No URL or credential input.
import {PGlite} from '@electric-sql/pglite'
import {randomBytes,randomUUID} from 'node:crypto'
import {prepareDemo} from './local-db.mts'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {api,digest} from './api.mts'
const db=new PGlite()
const server=api(await prepareDemo(db),'demo')
const full=process.argv.includes('--steady')
const samples={read:[],write:[],burst:[]}
const failures={}
try {
  const sessions=Array.from({length:500},()=>({id:randomUUID(),token:randomBytes(32).toString('hex')}))
  await db.exec('BEGIN')
  for(const {id,token} of sessions){
    await db.query('INSERT INTO students VALUES ($1)',[id])
    await db.query("INSERT INTO sessions VALUES ($1,$2,now()+interval '1 hour')",[digest(token),id])
  }
  await db.exec('COMMIT')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port+'/api/v1/me/profile'
  const start=performance.now()
  const rounds=full?60:2
  async function wave(i,count){
    await Promise.all(Array.from({length:count},async(_,j)=>{
      const index=(i*20+j)%sessions.length
      const session=sessions[index]
      const write=(j+Math.floor(i/25))%5===0
      const began=performance.now()
      try {
        const result=await fetch(url,{method:write?'PUT':'GET',headers:{authorization:'Bearer '+session.token,'content-type':'application/json'},
          body:write?JSON.stringify({ssc:index,hsc:400}):undefined,signal:AbortSignal.timeout(5000)})
        const data=await result.json()
        if(!result.ok){failures[result.status]=(failures[result.status]||0)+1;return}
        if(write) session.saved=index
        assert.equal(data.ssc,session.saved??null)
        samples[i===rounds?'burst':write?'write':'read'].push(performance.now()-began)
      } catch(error){failures[error.name]=(failures[error.name]||0)+1}
    }))
  }
  for(let i=0;i<=rounds;i++){
    const target=i*(full?15000:250)
    await sleep(Math.max(0,target-(performance.now()-start)))
    await wave(i,i===rounds?40:20)
    if(i%10===0) console.log('wave',i,'elapsed seconds',Math.round((performance.now()-start)/1000))
  }
  for(const [label,values] of Object.entries(samples)){
    values.sort((a,b)=>a-b)
    console.log(label,values.length,'p95 ms',values[Math.ceil(values.length*.95)-1]?.toFixed(1))
    assert.ok(values.length>0 && values[Math.ceil(values.length*.95)-1] <= (label==='read'?250:750))
  }
  console.log('errors',failures)
  assert.deepEqual(failures,{})
} finally { server.close(); await db.close() }
