const test = require('node:test')
const assert = require('node:assert/strict')
const evaluate = require('./public/match')
const {snapshots,demoDay} = require('./public/demo')
const assess = (...grades) => evaluate(snapshots,'river-econ',demoDay,grades).checks
test('inclusive minima', () => assert.deepEqual(assess('3','3.50'), ['pass','pass']))
test('missing and below threshold', () => assert.deepEqual(assess('', '3.49'), ['missing','low']))
test('bad input fails closed', () => {
  for (const value of ['5.01','-1','3e0',' ',null,'3.555','NaN']) {
    assert.equal(assess(value,'5')[0], 'invalid')
    assert.equal(assess('5',value)[1], 'invalid')
  }
})
