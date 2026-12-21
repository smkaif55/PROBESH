import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {api,digest} from './api.mts'
import {limiter} from './limits.mts'

test('limits reset and isolate clients',()=>{
  let now=0
  const limit=limiter(1,()=>now)
  assert.equal(limit('a'),0)
  assert.equal(limit('a'),60)
  assert.equal(limit('b'),0)
  now=60000
  assert.equal(limit('a'),0)
})

test('PostgreSQL profile boundary',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(await readFile(new URL('./001.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('./002.sql',import.meta.url),'utf8'))
  for(const file of ['003.sql','004.sql','005.sql']) await db.exec(await readFile(new URL(file,import.meta.url),'utf8'))
  async function student(){
    const id=randomUUID(), token=randomBytes(32).toString('hex')
    await db.query('INSERT INTO students VALUES ($1)',[id])
    await db.query("INSERT INTO sessions VALUES ($1,$2,now()+interval '1 hour')",[digest(token),id])
    return token
  }
  const a=await student(), b=await student()
  const server=api((sql,args)=>db.query(sql,args),'demo')
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close()})
  const addr=server.address()
  if(!addr || typeof addr==='string') throw Error('missing address')
  const url='http://127.0.0.1:'+addr.port+'/api/v1/me/profile'
  function request(token:string,body?:unknown,target=url){
    return fetch(target,{
      method:body===undefined?'GET':'PUT',body:JSON.stringify(body),
      headers:{authorization:'Bearer '+token,'content-type':'application/json'}
    })
  }
  const grades={ssc:345,hsc:500,math:400}
  const plan=url.replace('profile','plan')
  const item={programme:'delta-cs',tasks:3,lead:5,saved:true,revision:0}
  assert.equal((await request(a,item,plan)).status,200)
  assert.equal((await request(a,item,plan)).status,409)
  assert.deepEqual(await (await request(b,undefined,plan)).json(),[])
  assert.equal((await request(b,{...item,student_id:a},plan)).status,400)
  assert.equal((await request(b,{...item,lead:7},plan)).status,400)
  assert.equal((await request(b,{...item,tasks:0},plan)).status,200)
  assert.deepEqual(await (await request(a,undefined,plan)).json(),[{...item,revision:1}])
  assert.equal((await request(a,{...grades,math:501})).status,400)
  assert.equal((await request('')).status,401)
  assert.equal((await request('0'.repeat(64),grades)).status,401)
  assert.equal((await request(a,grades)).status,200)
  assert.deepEqual(await (await request(b)).json(),{ssc:null,hsc:null,math:null})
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
  const origin=new URL(url).origin
  const headers={origin,'x-probesh':'1'}
  const ticket=randomBytes(32).toString('hex')
  await db.query("INSERT INTO login_tickets SELECT $1,student_id,now()+interval '5 minutes' FROM profiles WHERE ssc=345",[digest(ticket)])
  const login=()=>fetch(origin+'/api/v1/login',{method:'POST',headers:{...headers,authorization:'Bearer '+ticket}})
  const response1=await login()
  assert.equal(response1.status,200)
  const raw=response1.headers.get('set-cookie')!
  assert.match(raw,/HttpOnly; SameSite=Strict; Path=\/api\/v1; Max-Age=1800/)
  const cookie=raw.split(';')[0]
  assert.equal((await login()).status,401)
  assert.deepEqual(await (await fetch(url,{headers:{cookie}})).json(),grades)
  const update={method:'PUT',body:JSON.stringify(grades)}
  assert.equal((await fetch(url,{...update,headers:{cookie,origin}})).status,403)
  assert.equal((await fetch(url,{...update,headers:{cookie,...headers,'content-type':'application/json'}})).status,200)
  const logout=(source:string)=>fetch(origin+'/api/v1/logout',{method:'POST',headers:{...headers,cookie,origin:source}})
  assert.equal((await logout('https://example.invalid')).status,403)
  assert.equal((await logout(origin)).status,200)
  assert.equal((await fetch(url,{headers:{cookie}})).status,401)
  for(let i=0;i<3;i++) assert.equal((await login()).status,401)
  const blocked=await login()
  assert.equal(blocked.status,429)
  assert.ok(Number(blocked.headers.get('retry-after'))>0)
})
