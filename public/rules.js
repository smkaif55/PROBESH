function assess(ssc, hsc) {
  return [ssc, hsc].map((v, i) => {
    if (v === '') return 'missing'
    if (typeof v !== 'string' || !/^[0-5](?:\.\d{1,2})?$/.test(v) || Number(v) > 5) return 'invalid'
    return Number(v) < [3, 3.5][i] ? 'low' : 'pass'
  })
}
if (typeof module !== 'undefined') module.exports = assess
