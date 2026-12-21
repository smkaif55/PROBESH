import {test} from 'node:test'
import assert from 'node:assert/strict'
import {api} from './api.mts'
import {randomBytes} from 'node:crypto'

async function fixture(t,query){
  const events=[]
  const server=api(query,'demo',e=>events.push(e))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close();server.closeAllConnections()})
  return {url:'http://127.0.0.1:'+server.address().port,events}
}
test('headers, failure privacy, request contracts and aggregate quotas',async t=>{
  const {url,events}=await fixture(t,async()=>{throw Error('synthetic private detail')})
  const headers={authorization:'Bearer '+randomBytes(32).toString('hex')}
  const profile=url+'/api/v1/me/profile'
  const response=await fetch(profile,{headers})
  assert.equal(response.status,503)
  assert.deepEqual(await response.json(),{error:'unavailable'})
  for(const [name,value] of Object.entries({'referrer-policy':'no-referrer','x-frame-options':'DENY',
     'cache-control':'no-store','cross-origin-resource-policy':'same-origin','x-content-type-options':'nosniff'}))
    assert.equal(response.headers.get(name),value)
  assert.equal((await fetch(profile,{headers,method:'POST'})).status,405)
  assert.equal((await fetch(profile,{headers,method:'PUT',body:'text'})).status,415)
  assert.equal((await fetch(profile,{headers:{...headers,'content-type':'application/json'},method:'PUT',body:'{'})).status,400)
  assert.equal((await fetch(url+'/backend/001.sql')).status,404)
  assert.equal((await fetch(url+'/?private_detail=456')).status,404)
  assert.equal((await fetch(url+'/',{headers:{origin:'https://example.invalid'}})).status,403)
  assert.equal(events.length,7)
  for(const event of events) assert.deepEqual(Object.keys(event).sort(),['elapsedMs','route','status'])
  assert.ok(!JSON.stringify(events).includes('private_detail'))
  for(let i=7;i<120;i++){
    const res=await fetch(url+'/api/v1/health')
    assert.equal(res.status,200)
    await res.text()
  }
  const limited=await fetch(url+'/api/v1/health')
  assert.equal(limited.status,429)
  assert.ok(Number(limited.headers.get('retry-after'))>0)
})
test('bounded DB work and recovery after saturation',async t=>{
  let release
  const gate=new Promise(resolve=>{release=resolve})
  let pending=0
  const {url}=await fixture(t,async()=>{pending++;await gate;return {rows:[]}})
  const get=()=>fetch(url+'/api/v1/me/profile',{headers:{authorization:'Bearer '+randomBytes(32).toString('hex')},signal:AbortSignal.timeout(5000)})
  const batch=Array.from({length:33},get)
  try{
    const first=await Promise.race(batch)
    assert.equal(first.status,503)
    assert.equal(pending,32)
  }finally{release()}
  const statuses=(await Promise.all(batch)).map(r=>r.status)
  assert.equal(statuses.filter(s=>s===401).length,32)
  assert.equal((await get()).status,401)
})
