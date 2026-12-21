const test=require('node:test')
const assert=require('node:assert/strict')
const timeline=require('./public/dates')
test('one current reminder per event, no revival after withdrawal or conflicting edits',()=>{
  const plans=new Map([['a',{saved:true,lead:0}]])
  const old=['a','2026-12-28T14:00','2027-01-01T10:00','2027-01-01T11:00',1,'2026-12-19T12:00']
  const next=[...old]
  next[1]='2026-12-27T14:00'
  next[4]=2
  next[5]='2026-12-21T08:00'
  const now='2026-12-21T09:00'
  const events=timeline(plans,now,[next,old,next])
  assert.equal(events.length,2)
  assert.deepEqual(events.filter(e=>e.alert).map(e=>e.start),[next[1]])
  assert.equal(timeline(plans,'2026-12-20T09:00',[old,next])[0].revision,1)
  assert.equal(timeline(plans,now,[old,[...next,true]]).length,0)
  assert.equal(timeline(plans,now,[old,next,[...next,true]]).length,0)
  plans.get('a').lead=-1
  assert.ok(timeline(plans,now,[old,next]).every(e=>!e.alert))
})
test('Dhaka reminders respect opt-out, start time and exam overlap',()=>{
  const plans=new Map([['delta-cs',{saved:true,lead:1}],['river-econ',{saved:true,lead:-1}]])
  const events=timeline(plans,'2026-12-21T09:00')
  assert.equal(events.filter(e=>e.alert).length,1)
  assert.equal(events.filter(e=>e.conflict).length,2)
  assert.equal(timeline(plans,'2026-12-22T17:00').filter(e=>e.alert).length,0)
  plans.get('delta-cs').saved=false
  assert.equal(timeline(plans,'2026-12-26T09:00').some(e=>e.alert||e.conflict),false)
})
