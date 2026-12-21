const el = id => document.getElementById(id)
let bn = false
const t = (en, bangla) => bn ? bangla : en
function render() {
  document.documentElement.lang = t('en','bn')
  el('lang').textContent = t('বাংলা','English')
  el('demo').textContent = t('FICTIONAL PROGRAMME • DEMO 01','কাল্পনিক প্রোগ্রাম • ডেমো ০১')
  el('heading').textContent = t('Check your eligibility','যোগ্যতা যাচাই করুন')
  el('info').textContent = t('Try sample grades. Meeting both minimums does not guarantee admission.','নমুনা জিপিএ দিয়ে চেষ্টা করুন। দুটি শর্ত পূরণ করলেও ভর্তি নিশ্চিত নয়।')
  el('check').textContent = t('Check grades','যাচাই করুন')
  el('result').textContent = ''
}
el('lang').onclick = () => { bn = !bn; render() }
const inputs = [el('ssc'), el('hsc')]
for (const input of inputs) input.oninput = () => { el('result').textContent = '' }
el('check').onclick = () => {
  const labels = {
    missing:t('Enter a grade','জিপিএ দিন'),
    invalid:t('Use 0–5 with up to two decimal places','০–৫ এর মধ্যে দশমিকের পর সর্বোচ্চ দুই ঘর দিন'),
    low:t('Below minimum','ন্যূনতমের কম'),
    pass:t('Meets minimum','শর্ত পূরণ হয়েছে')
  }
  const grades = inputs.map(input => input.value.trim().replace(/[০-৯]/g, d => String(d.charCodeAt(0)-0x9e6)))
  el('result').textContent = assess(...grades).map((key,i) => ['SSC','HSC'][i]+' — '+labels[key]).join(' • ')
}
render()
