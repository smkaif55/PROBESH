const test = require('node:test')
const assert = require('node:assert/strict')
const evaluate = require('./public/match')
const {snapshots,demoDay} = require('./public/demo')
const check = (grades,day=demoDay,records=snapshots) => evaluate(records,'delta-cs',day,grades)
test('correction changes math cutoff on effective day', () => {
  const grades = ['3','3.5','3']
  assert.equal(check(grades,'2026-12-14').status,'pass')
  assert.deepEqual(check(grades).checks,['pass','pass','low'])
  assert.equal(check(grades).evidence,'DEMO/delta-cs/2')
})
test('missing subject only blocks programmes requiring it', () => {
  assert.equal(check(['5','5']).status,'missing')
  assert.equal(evaluate(snapshots,'river-econ',demoDay,['5','5']).status,'pass')
})
test('expired or unsupported revisions never revive older rules', () => {
  for(const [override,status] of [[{end:demoDay},'expired'],[{evidence:''},'review'],[{min:[]},'review']]){
    assert.equal(check(['5','5','5'],demoDay,[...snapshots,{...snapshots[1],version:3,...override}]).status,status)
  }
})
test('before publication and exclusive expiry',()=>{
  assert.equal(check([],'2026-10-31').status,'unavailable')
  assert.equal(check([],'2027-01-01').status,'expired')
})
test('Bengali boundary grades and invalid input',()=>{
  assert.equal(check(['৩','৩.৫০','৪']).status,'pass')
  assert.equal(check(['5.01','5','5']).status,'invalid')
})
