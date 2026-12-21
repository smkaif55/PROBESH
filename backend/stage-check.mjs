import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {request} from 'node:https'
import {randomBytes,randomUUID} from 'node:crypto'
import pg from 'pg'
import {generateKeyPair,SignJWT} from 'jose'
import {stagingServer} from './staging.mts'
import {verifier} from './identity.mts'
import {checkCleanup,cleanup} from './cleanup.mts'

async function test(){
  const dir=process.env.PGHOST
  if(!dir?.startsWith('/tmp/') || process.env.PGDATABASE!=='stage_check') throw Error('Disposable database required')
  const tls={key:await readFile(dir+'/server.key'),cert:await readFile(dir+'/server.crt')}
  const admin=new pg.Pool({host:dir,max:1})
  const appSecret=randomBytes(32).toString('hex'),jobSecret=randomBytes(32).toString('hex')
  const pool=new pg.Pool({host:dir,user:'stage_web',password:appSecret,max:2,statement_timeout:3000})
  const jobs=new pg.Pool({host:dir,user:'stage_jobs',password:jobSecret,max:1})
  let server
  try{
    const issuer='https://issuer.invalid'
    const keys=await generateKeyPair('RS256')
    const verify=verifier(async()=>keys.publicKey,issuer,'api','web')
    await assert.rejects(stagingServer(admin,verify,tls),/privileged/)
    await admin.query("CREATE ROLE stage_web LOGIN PASSWORD '"+appSecret+"' IN ROLE probesh_api")
    await admin.query("CREATE ROLE stage_jobs LOGIN PASSWORD '"+jobSecret+"' IN ROLE probesh_cleanup")
    for(const subject of ['alpha','beta']){
      const id=randomUUID()
      await admin.query('INSERT INTO students VALUES ($1)',[id])
      await admin.query('INSERT INTO identities VALUES ($1,$2,$3)',[issuer,subject,id])
    }
    server=await stagingServer(pool,verify,tls)
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    const origin='https://127.0.0.1:'+server.address().port
    function call(path,method='GET',headers={},body){
      return new Promise((resolve,reject)=>{
        const req=request(origin+'/api/v1/'+path,{method,ca:tls.cert,timeout:5000,
          headers:{origin,'X-Probesh':'1','content-type':'application/json',...headers}},res=>{
          let text=''
          res.on('data',c=>{text+=c})
          res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}))
        })
        req.on('timeout',()=>req.destroy(Error('timeout')))
        req.on('error',reject)
        req.end(JSON.stringify(body))
      })
    }
    const login=async subject=>{
      const token=await new SignJWT({scope:'probesh:profile',client_id:'web'}).setProtectedHeader({alg:'RS256',typ:'at+jwt'})
        .setIssuer(issuer).setSubject(subject).setAudience('api').setJti(randomUUID()).setIssuedAt().setExpirationTime('5m').sign(keys.privateKey)
      const go=()=>call('login','POST',{authorization:'Bearer '+token})
      const r=await go()
      assert.equal(r.status,200)
      assert.equal((await go()).status,401)
      const raw=r.headers['set-cookie'][0]
      assert.ok(raw.startsWith('__Host-probesh=') && raw.includes('; Secure; HttpOnly; SameSite=Strict; Path=/;'))
      return {cookie:raw.split(';')[0]}
    }
    const a=await login('alpha'),b=await login('beta')
    const profile='me/profile',plan='me/plan'
    const values=[{ssc:300,hsc:440,math:400},{ssc:410,hsc:430,math:null}]
    for(const [i,h] of [a,b].entries()) assert.equal((await call(profile,'PUT',h,values[i])).status,200)
    await Promise.all(Array.from({length:12},async(_,i)=>{
      const r=await call(profile,'GET',i%2?b:a)
      assert.equal(r.status,200)
      assert.deepEqual(JSON.parse(r.text),values[i%2])
    }))
    assert.equal((await call(profile,'PUT',{...a,origin:'https://example.invalid'},values[1])).status,403)
    const item={programme:'delta-cs',tasks:1,saved:true,lead:5,revision:0}
    assert.equal((await call(plan,'PUT',a,item)).status,200)
    assert.equal((await call(plan,'PUT',a,item)).status,409)
    assert.equal((await call(plan,'GET',b)).text,'[]')
    assert.equal((await pool.query('SELECT * FROM profiles')).rowCount,0)
    assert.equal((await call('logout','POST',a)).status,200)
    assert.equal((await call(profile,'GET',a)).status,401)
    assert.equal((await jobs.query(checkCleanup)).rows[0].safe,true)
    await assert.rejects(jobs.query('SELECT student_id FROM sessions'),/permission denied/)
    await cleanup(sql=>jobs.query(sql))
    console.log('HTTPS, real PostgreSQL roles, concurrent profile separation, token replay, logout and cleanup passed')
  }finally{
    server?.close()
    await Promise.all([admin.end(),pool.end(),jobs.end()])
  }
}
test().catch(e=>{
  console.error('Staging failed',e.code??e.name,e.stack?.split('\n').find(line=>line.includes('stage-check.mjs:'))?.match(/stage-check.mjs:\d+/)?.[0])
  process.exitCode=1
})
