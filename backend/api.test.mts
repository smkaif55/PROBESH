import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {api,digest} from './api.mts'

test('PostgreSQL profile boundary',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(await readFile(new URL('./001.sql',import.meta.url),'utf8'))
  async function student(){
    const id=randomUUID(), token=randomBytes(32).toString('hex')
    await db.query('INSERT INTO students VALUES ($1)',[id])
    await db.query("INSERT INTO sessions VALUES ($1,$2,now()+interval '1 hour')",[digest(token),id])
    return token
  }
  const a=await student(), b=await student()
  const server=api((sql,args)=>db.query(sql,args))
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close()})
  const addr=server.address()
  if(!addr || typeof addr==='string') throw Error('missing address')
  const url='http://127.0.0.1:'+addr.port+'/api/v1/me/profile'
  function request(token:string,body?:unknown){
    return fetch(url,{
      method:body===undefined?'GET':'PUT',body:JSON.stringify(body),
      headers:{authorization:'Bearer '+token,'content-type':'application/json'}
    })
  }
  const grades={ssc:345,hsc:500}
  assert.equal((await request('')).status,401)
  assert.equal((await request('0'.repeat(64),grades)).status,401)
  assert.equal((await request(a,grades)).status,200)
  assert.deepEqual(await (await request(b)).json(),{ssc:null,hsc:null})
  assert.equal((await request(b,{...grades,student_id:a})).status,400)
  assert.equal((await request(b,{ssc:501,hsc:0})).status,400)
  assert.equal((await request(b,'x'.repeat(600))).status,413)
  assert.equal((await request(b,{ssc:0,hsc:400})).status,200)
  const response=await request(a)
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.deepEqual(await response.json(),grades)
  await db.query('UPDATE sessions SET expires_at=now() WHERE digest=$1',[digest(a)])
  assert.equal((await request(a)).status,401)
  assert.equal((await request(a,grades)).status,401)
  await db.query('DELETE FROM sessions WHERE digest=$1',[digest(b)])
  assert.equal((await request(b)).status,401)
})
