const test=require('node:test')
const assert=require('node:assert/strict')
const timeline=require('./public/dates')
test('Dhaka reminders respect opt-out, start time and exam overlap',()=>{
  const plans=new Map([['delta-cs',{saved:true,lead:1}],['river-econ',{saved:true,lead:-1}]])
  const events=timeline(plans,'2026-12-21T09:00')
  assert.equal(events.filter(e=>e.alert).length,1)
  assert.equal(events.filter(e=>e.conflict).length,2)
  assert.equal(timeline(plans,'2026-12-22T17:00').filter(e=>e.alert).length,0)
  plans.get('delta-cs').saved=false
  assert.equal(timeline(plans,'2026-12-26T09:00').some(e=>e.alert||e.conflict),false)
})
