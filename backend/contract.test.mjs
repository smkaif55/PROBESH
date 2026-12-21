import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import Ajv from 'ajv/dist/2020.js'
import {spec} from './contract.mjs'
import {api} from './api.mts'
import {randomBytes} from 'node:crypto'
test('published contract and strict field validation',async()=>{
  const saved=JSON.parse(await readFile(new URL('./openapi.json',import.meta.url)))
  assert.deepEqual(saved,spec)
  const ajv=new Ajv({strict:true})
  const checks=Object.fromEntries(Object.entries(saved.components.schemas).map(([name,s])=>[name,ajv.compile(s)]))
  assert.equal(checks.Grades({ssc:450,hsc:410}),true)
  assert.equal(checks.Grades({ssc:451,hsc:0,student_id:'extra'}),false)
  assert.equal(checks.Change({programme:'delta-cs',saved:true,tasks:8,lead:0,revision:0}),false)
  assert.equal(checks.Plans([{programme:'delta-cs',saved:true,tasks:1,lead:0,revision:1}]),true)
})
test('unauthenticated HTTP calls match error contract',async t=>{
  const server=api(async()=>({rows:[]}),'demo')
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  const validate=new Ajv().compile(spec.components.schemas.Error)
  for(const [path,operations] of Object.entries(spec.paths)){
    for(const method of Object.keys(operations)){
      const r=await fetch(origin+'/api/v1'+path,{method,headers:{origin,'X-Probesh':'1'}})
      const data=await r.json()
      if(path==='/health'){assert.deepEqual(data,{alive:true});continue}
      assert.equal(r.status,401)
      assert.ok(validate(data))
    }
  }
  const key=randomBytes(32).toString('hex')
  const headers={authorization:'Bearer '+key,'content-type':'application/json'}
  for(const data of [{ssc:-1,hsc:500},{ssc:400,hsc:null},{ssc:500,hsc:500,math:'500'},{ssc:500,hsc:401,student_id:1}]){
    const r=await fetch(origin+'/api/v1/me/profile',{method:'PUT',headers,body:JSON.stringify(data)})
    assert.equal(r.status,400)
    assert.ok(validate(await r.json()))
  }
})
