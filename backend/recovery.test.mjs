import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'

test('transaction rollback, snapshot restore, revoke restored credentials and erase student',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  for(const file of ['001','002','003','004','005','006','007'])
    await db.exec(await readFile(new URL(file+'.sql',import.meta.url),'utf8'))
  const id=randomUUID()
  await db.query('INSERT INTO students VALUES ($1)',[id])
  await db.query('INSERT INTO profiles VALUES ($1,410,451,500)',[id])
  await db.query("INSERT INTO plans VALUES ($1,'river-econ',true,3,5,2)",[id])
  await db.query("INSERT INTO sessions VALUES (repeat('a',64),$1,now()+interval '1 hour')",[id])
  await db.query("INSERT INTO login_tickets VALUES (repeat('b',64),$1,now()+interval '1 hour')",[id])
  await db.exec('BEGIN')
  await db.exec('UPDATE profiles SET ssc=0')
  await assert.rejects(db.exec('UPDATE plans SET tasks=9'),/check constraint/)
  await db.exec('ROLLBACK')
  const backup=await db.dumpDataDir('gzip')
  await db.exec('DELETE FROM students')
  assert.equal((await db.query('SELECT * FROM profiles')).rows.length,0)
  const start=performance.now()
  const restored=new PGlite({loadDataDir:backup})
  t.after(()=>restored.close())
  await restored.exec('BEGIN; DELETE FROM sessions; DELETE FROM login_tickets; COMMIT')
  assert.deepEqual((await restored.query('SELECT ssc,hsc,math,tasks,lead,revision FROM profiles JOIN plans USING(student_id)')).rows,
    [{ssc:410,hsc:451,math:500,tasks:3,lead:5,revision:2}])
  for(const table of ['sessions','login_tickets']) assert.equal((await restored.query('SELECT * FROM '+table)).rows.length,0)
  await restored.exec('SET ROLE probesh_api')
  await assert.rejects(restored.exec('DELETE FROM students'),/permission denied/)
  t.diagnostic('Synthetic snapshot bytes '+backup.size+', restore and check ms '+Math.round(performance.now()-start))
})
