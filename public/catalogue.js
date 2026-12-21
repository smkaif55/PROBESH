const el = id => document.getElementById(id)
const inputs = ['ssc','hsc','math'].map(el)
let bn = false
let checked = false
const t = (en, bangla) => bn ? bangla : en
function render() {
  document.documentElement.lang = t('en','bn')
  el('lang').textContent = t('বাংলা','English')
  el('demo').textContent = t('FICTIONAL CATALOGUE • DHAKA','কাল্পনিক তালিকা • ঢাকা')+' · '+demoDay
  el('heading').textContent = t('Compare programmes','প্রোগ্রাম তুলনা করুন')
  el('info').textContent = t('Use sample grades from 0 to 5. A match does not guarantee admission.','০ থেকে ৫ এর মধ্যে নমুনা গ্রেড দিন। শর্ত পূরণ করলেও ভর্তি নিশ্চিত নয়।')
  el('subject').textContent = t('HSC Mathematics grade point','এইচএসসি গণিতের গ্রেড পয়েন্ট')
  el('check').textContent = t('Check all programmes','সব প্রোগ্রাম যাচাই করুন')
  const labels = {
    missing:t('Grade needed','গ্রেড প্রয়োজন'),
    invalid:t('Enter 0–5 with up to two decimals','০–৫ এর মধ্যে দশমিকের পর সর্বোচ্চ দুই ঘর দিন'),
    low:t('Below minimum','ন্যূনতমের কম'),
    pass:t('Meets minimum','শর্ত পূরণ হয়েছে'),
    expired:t('Expired','মেয়াদ শেষ'),
    review:t('Needs review','পর্যালোচনা প্রয়োজন'),
    unavailable:t('Unavailable','তথ্য নেই')
  }
  const names = ['SSC','HSC',t('Maths','গণিত')]
  el('result').replaceChildren(...programmes.map(([id,en,bengali,title,translated])=>{
    const r = evaluateProgramme(snapshots,id,demoDay,inputs.map(input=>input.value))
    const item = document.createElement('article')
    function add(tag,text) {
      const node = document.createElement(tag)
      node.textContent = text
      item.append(node)
    }
    add('h2',t(title,translated))
    add('div',t(en,bengali))
    if (!r.checks) add('strong',labels[r.status])
    else {
      add('small',r.evidence)
      if (checked) add('p',t('Overall — ','ফলাফল — ')+labels[r.status])
      r.min.forEach((n,i)=>add('div',names[i]+' ≥ '+n.toFixed(2)+(checked?' — '+labels[r.checks[i]]:'')))
    }
    return item
  }))
}
el('lang').onclick = () => { bn = !bn; render() }
for (const input of inputs) input.oninput = () => {
  if (checked) { checked = false; render() }
}
el('check').onclick = () => { checked = true; render() }
render()
