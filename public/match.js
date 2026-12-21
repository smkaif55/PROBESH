function evaluateProgramme(records,id,day,grades) {
  const current = records.filter(r => r.id === id && r.start <= day)
    .sort((a,b) => b.version - a.version)[0]
  if (!current) return {status:'unavailable'}
  const {version,end,min,evidence} = current
  if (day >= end) return {version,status:'expired'}
  if (!evidence?.trim() || !Array.isArray(min) || ![2,3].includes(min.length) ||
      !Array.from(min).every(n => Number.isFinite(n) && n >= 0 && n <= 5))
    return {version,status:'review'}
  const checks = min.map((threshold,i) => {
    let value = grades[i]
    if (value === undefined || value === '') return 'missing'
    if (typeof value !== 'string') return 'invalid'
    value = value.trim().replace(/[০-৯]/g, d => String(d.charCodeAt(0)-0x9e6))
    if (!/^[0-5](?:\.\d{1,2})?$/.test(value) || Number(value)>5) return 'invalid'
    return Number(value) < threshold ? 'low' : 'pass'
  })
  const status = ['invalid','low','missing'].find(s => checks.includes(s)) || 'pass'
  return {version,evidence,min,checks,status}
}
if (typeof module !== 'undefined') module.exports = evaluateProgramme
