import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import {generateKeyPair,SignJWT} from 'jose'
import {verifier} from './identity.mts'
import {api} from './api.mts'
import {cleanup} from './cleanup.mts'

test('managed identity exchange, restricted roles and cleanup',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  for(const file of ['001.sql','002.sql','003.sql','004.sql','005.sql']){
    await db.exec(await readFile(new URL(file,import.meta.url),'utf8'))
  }
  const issuer='https://issuer.invalid'
  const id=randomUUID()
  await db.query('INSERT INTO students VALUES ($1)',[id])
  await db.query("INSERT INTO identities VALUES ($1,'alice',$2)",[issuer,id])
  await db.query("INSERT INTO sessions VALUES (repeat('a',64),$1,now()-interval '1 second')",[id])
  await db.exec('SET ROLE probesh_api')
  await assert.rejects(db.exec('DELETE FROM identities'),/permission denied/)
  await assert.rejects(db.exec('SELECT * FROM login_tickets'),/permission denied/)
  const keys=await generateKeyPair('RS256')
  const verify=verifier(async()=>keys.publicKey,issuer,'api','web')
  const sign=(overrides:Record<string,unknown>={},key=keys.privateKey)=>new SignJWT({
    iss:issuer,aud:'api',sub:'alice',client_id:'web',scope:'probesh:profile',
    exp:Math.floor(Date.now()/1000)+300,...overrides
  }).setProtectedHeader({alg:'RS256',typ:'at+jwt'}).setIssuedAt().setJti(randomUUID()).sign(key)
  for(const mismatch of [{iss:'wrong'},{aud:'wrong'},{client_id:'wrong'},{scope:'other'},{exp:1}]){
    assert.equal(await verify(await sign(mismatch)),null)
  }
  assert.equal(await verify(await sign({},(await generateKeyPair('RS256')).privateKey)),null)
  const server=api((sql,args)=>db.query(sql,args),verify)
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close()})
  const addr=server.address()
  if(!addr || typeof addr==='string') throw Error('missing address')
  const origin='http://127.0.0.1:'+addr.port
  const headers={origin,'x-probesh':'1'}
  const login=(token:string)=>fetch(origin+'/api/v1/login',{method:'POST',headers:{...headers,authorization:'Bearer '+token}})
  assert.equal((await login('a'.repeat(64))).status,401)
  assert.equal((await login(await sign({sub:'unknown'}))).status,401)
  const token=await sign()
  const result=await login(token)
  assert.equal(result.status,200)
  assert.equal((await login(token)).status,401)
  const cookie=result.headers.get('set-cookie')!.split(';')[0]
  const profile=origin+'/api/v1/me/profile'
  const save=()=>fetch(profile,{method:'PUT',headers:{...headers,cookie,'content-type':'application/json'},body:'{"ssc":330,"hsc":410}'})
  assert.equal((await save()).status,200)
  assert.equal((await save()).status,200)
  await db.exec('RESET ROLE; SET ROLE probesh_cleanup')
  await assert.rejects(db.exec('SELECT * FROM profiles'),/permission denied/)
  await cleanup(sql=>db.query(sql))
  assert.equal((await db.query('SELECT digest FROM sessions')).rows.length,1)
  await db.exec('RESET ROLE; SET ROLE probesh_api')
  assert.deepEqual(await (await fetch(profile,{headers:{cookie}})).json(),{ssc:330,hsc:410,math:null})
})
