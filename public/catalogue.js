const el=id=>document.getElementById(id)
const inputs=['ssc','hsc','math'].map(el)
let bn=false,checked=false,view=0
let serverDown=false
let month=0,selectedDay=''
const t=(en,bangla)=>bn?bangla:en
const nameOf=id=>programmes.find(p=>p[0]===id)[bn?4:3]
function filterSources(){
  const term=el('sourceQuery').value.trim().toLowerCase()
  let found=0
  for(const row of document.querySelectorAll('.sources>div')){
    row.hidden=!(row.dataset.terms+' '+row.textContent.toLowerCase()).includes(term)
    if(!row.hidden) found++
  }
  el('sourceStatus').textContent=found?'':t('No matching institution or subject.','প্রতিষ্ঠান বা বিষয় পাওয়া যায়নি।')
}
el('sourceQuery').oninput=filterSources
const add=(parent,tag,text='',cls='')=>{
  const node=document.createElement(tag)
  node.textContent=text
  node.className=cls
  parent.append(node)
  return node
}
function controls(){
  el('restart').textContent=t('The local demo is unavailable. Open Start-Demo.cmd and reconnect. The catalogue still works offline.','লোকাল সার্ভার পাওয়া যাচ্ছে না। Start-Demo.cmd চালু করে আবার সংযোগ দিন। অফলাইনে তালিকা দেখা যাবে।')
  el('retry').textContent=t('Reconnect','আবার সংযোগ দিন')
  el('sourceTitle').textContent=t('Official admissions sites','বিশ্ববিদ্যালয়ের ভর্তি সংক্রান্ত ওয়েবসাইট')
  el('sourceNote').textContent=t('External links · Checked 21 Dec 2026. These universities are separate from the fictional catalogue. Confirm dates on their own sites.','বাহ্যিক লিংক · ২১ ডিসেম্বর ২০২৬ তারিখে যাচাই করা হয়েছে। এই বিশ্ববিদ্যালয়গুলো কাল্পনিক তালিকার অংশ নয়। নিজস্ব সাইটে তারিখ নিশ্চিত করুন।')
  el('dhaka').textContent=t('University of Dhaka ↗','ঢাকা বিশ্ববিদ্যালয় ↗')
  el('rajshahi').textContent=t('University of Rajshahi ↗','রাজশাহী বিশ্ববিদ্যালয় ↗')
  el('diu').textContent=t('Daffodil International University ↗','ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি ↗')
  el('sourcesJump').textContent=t('Official sites ↓','আসল ওয়েবসাইট ↓')
  el('sourceFilter').textContent=t('Search official sources by university or subject','বিশ্ববিদ্যালয় বা বিষয় দিয়ে খুঁজুন')
  el('eco').textContent=t('BSS in Economics ↗','অর্থনীতিতে বিএসএস ↗')
  el('cse').textContent=t('Computer Science & Engineering department ↗','কম্পিউটার সায়েন্স ও ইঞ্জিনিয়ারিং বিভাগ ↗')
  el('swe').textContent=t('Software Engineering department ↗','সফটওয়্যার ইঞ্জিনিয়ারিং বিভাগ ↗')
  filterSources()
  el('helpTitle').textContent=t('Demo help and privacy','ডেমো সহায়তা ও গোপনীয়তা')
  el('helpText').textContent=t('Use sample grades only. This server shares one practice account. Press Enter in the terminal for a new ticket. Stopping the server clears saved data. Reminders appear here only, using the sample clock. Never share tickets, passwords or grades in a support request.','শুধু নমুনা ফলাফল ব্যবহার করুন। এই সার্ভারে সবার জন্য একটি ডেমো অ্যাকাউন্ট। নতুন টিকিটের জন্য টার্মিনালে এন্টার চাপুন। সার্ভার বন্ধ করলে তথ্য মুছে যায়। অনুস্মারক শুধু এখানে নমুনা সময় অনুযায়ী দেখা যায়। সহায়তা চাইলে টিকিট, পাসওয়ার্ড বা ফলাফল শেয়ার করবেন না।')
  const pages=[t('Explore','খুঁজুন'),t('Shortlist','পছন্দ'),t('Tracker','অগ্রগতি'),t('Calendar','ক্যালেন্ডার')]
  el('nav').replaceChildren()
  pages.forEach((title,i)=>{
    const button=add(el('nav'),'button',title)
    button.id='page'+i
    if(view===i) button.setAttribute('aria-current','page')
    button.onclick=()=>{
      view=i
      selectedDay=''
      el('planFeedback').textContent=''
      controls()
      render()
      el('page'+i).focus()
    }
  })
  const saved=el('university').value
  el('university').replaceChildren()
  add(el('university'),'option',t('All universities','সব বিশ্ববিদ্যালয়')).value=''
  for(const p of [programmes[0],programmes[1]]) add(el('university'),'option',p[bn?2:1]).value=p[1]
  el('university').value=saved
  el('lang').textContent=t('বাংলা','English')
  el('theme').textContent=document.documentElement.classList.contains('dark')?t('Light','আলো'):t('Dark','গাঢ়')
  el('grades').textContent=t('Your grades','আপনার ফলাফল')
  el('subject').textContent=t('HSC Mathematics · optional','এইচএসসি গণিত · ঐচ্ছিক')
  el('check').textContent=t('Check eligibility','যোগ্যতা যাচাই করুন')
  el('find').textContent=t('Search programmes','প্রোগ্রাম খুঁজুন')
  el('filter').textContent=t('University','বিশ্ববিদ্যালয়')
  el('demo').textContent=t('Fictional demo · Dhaka · 21 Dec 2026','কাল্পনিক ডেমো · ঢাকা · ২১ ডিসেম্বর ২০২৬')
}
function requirements(article,id){
  const r=evaluateProgramme(snapshots,id,demoDay,inputs.map(input=>input.value))
  const labels={missing:t('Grade needed','গ্রেড প্রয়োজন'),invalid:t('Use 0–5, up to two decimals','০–৫ এর মধ্যে দশমিকের পর সর্বোচ্চ দুই ঘর দিন'),
    low:t('Below minimum','ন্যূনতমের কম'),pass:t('Meets minimum','শর্ত পূরণ হয়েছে'),
    expired:t('Expired','মেয়াদ শেষ'),review:t('Needs review','পর্যালোচনা প্রয়োজন'),unavailable:t('Unavailable','তথ্য নেই')}
  if(!r.checks){add(article,'strong',labels[r.status]);return}
  if(checked) add(article,'p',t('Overall · ','ফলাফল · ')+labels[r.status])
  const details=add(article,'details')
  details.open=checked
  add(details,'summary',t('Entry requirements','ভর্তির শর্ত')+' · '+r.evidence)
  r.min.forEach((n,i)=>add(details,'div',['SSC','HSC',t('Maths','গণিত')][i]+' ≥ '+n.toFixed(2)+(checked?' — '+labels[r.checks[i]]:'')))
}
function track(article,id){
  const {tasks,lead}=planner.get(id)
  const steps=[t('Review requirements','শর্ত যাচাই'),t('Prepare documents','কাগজপত্র প্রস্তুত'),t('Record submission','জমা দেওয়ার তথ্য নিশ্চিত')]
  const count=steps.filter((_,i)=>tasks&(1<<i)).length
  const bar=add(article,'progress')
  bar.max=3
  bar.value=count
  bar.setAttribute('aria-label',nameOf(id))
  add(article,'strong',count+t(' of 3 tasks complete',' / ৩ কাজ সম্পন্ন'))
  steps.forEach((text,i)=>{
    const label=add(article,'label','','task')
    const box=add(label,'input')
    box.type='checkbox'
    box.id=id+'-step'+i
    box.checked=Boolean(tasks&(1<<i))
    box.onchange=()=>planner.change(id,{tasks:tasks^(1<<i)})
    label.append(text)
  })
  const select=add(add(article,'label',t('In-app reminder and date changes','অ্যাপে অনুস্মারক ও তারিখ পরিবর্তনের বার্তা')),'select')
  select.id=id+'-lead'
  for(const days of [-1,0,1,5,10]){
    const label=days<0?t('Off','বন্ধ'):days===0?t('Same day','একই দিনে'):days+t(days===1?' day before':' days before',' দিন আগে')
    add(select,'option',label).value=days
  }
  select.value=lead
  select.onchange=()=>planner.change(id,{lead:Number(select.value)})
  add(article,'div',t('Enabled reminders also show revised dates. Off silences both.','অনুস্মারক চালু থাকলে পরিবর্তিত তারিখও দেখাবে। বন্ধ করলে দুটোই বন্ধ হবে।'),'meta')
}
function calendar(parent,events){
  const start=new Date(Date.UTC(2026,11+month,1))
  const format=(date,options)=>date.toLocaleDateString(t('en-GB','bn-BD'),{...options,timeZone:'UTC'})
  const panel=add(parent,'div','','block')
  const head=add(panel,'div','','row')
  add(head,'h2',format(start,{month:'long',year:'numeric'}))
  const next=add(head,'button',month?t('← December','← ডিসেম্বর'):t('January →','জানুয়ারি →'),'secondary')
  next.id='month'
  next.onclick=()=>{month=1-month;selectedDay='';render();el('month').focus()}
  const grid=add(panel,'div','','month')
  for(let i=0;i<7;i++) add(grid,'b',format(new Date(Date.UTC(2026,11,6+i)),{weekday:'short'}))
  for(let i=0;i<start.getUTCDay();i++) add(grid,'span')
  for(let date=new Date(start);date.getUTCMonth()===start.getUTCMonth();date.setUTCDate(date.getUTCDate()+1)){
    const iso=date.toISOString().slice(0,10)
    const count=events.filter(e=>e.start.startsWith(iso)).length
    const cell=add(grid,count?'button':'span',format(date,{day:'numeric'}))
    if(count){
      cell.id='date-'+iso
      cell.setAttribute('aria-label',iso+' · '+count+t(' events',' ইভেন্ট'))
      cell.setAttribute('aria-pressed',String(selectedDay===iso))
      cell.onclick=()=>{selectedDay=selectedDay===iso?'':iso;render();el(cell.id).focus()}
    }
  }
  add(panel,'div',selectedDay?t('Select the same day again for all dates.','সব তারিখের জন্য একই দিন আবার বাছুন।'):t('Select a highlighted day to filter the agenda.','তালিকা দেখতে চিহ্নিত দিন বাছুন।'),'meta')
}
function render(){
  document.documentElement.lang=t('en','bn')
  document.body.classList.toggle('explore',view===0)
  el('heading').textContent=[t('Find your programme','প্রোগ্রাম খুঁজুন'),t('Your shortlist','পছন্দের তালিকা'),t('Application tracker','আবেদনের অগ্রগতি'),t('Admissions calendar','ভর্তি ক্যালেন্ডার')][view]
  el('info').textContent=[t('Compare sample grades from 0 to 5. Meeting the minimums does not guarantee admission.','০ থেকে ৫ এর মধ্যে নমুনা গ্রেড দিন। শর্ত পূরণ করলেও ভর্তি নিশ্চিত নয়।'),
    t('Compare saved choices. Removing a choice pauses reminders and keeps task progress.','পছন্দগুলো তুলনা করুন। সরালে অনুস্মারক বন্ধ হবে, কাজের অগ্রগতি থাকবে।'),
    t('Manual checklist only. Nothing is submitted to a university.','নিজের কাজের তালিকা। বিশ্ববিদ্যালয়ে কোনো আবেদন পাঠানো হয় না।'),
    t('Sample dates only · Asia/Dhaka · Check official notices before applying.','শুধু নমুনা তারিখ · ঢাকা সময় · আবেদনের আগে সরকারি বিজ্ঞপ্তি দেখুন।')][view]
  el('filters').hidden=view!==0
  el('jump').hidden=view!==0
  el('jump').textContent=t('Jump to programme search ↓','প্রোগ্রাম অনুসন্ধানে যান ↓')
  const events=planner.events()
  const due=events.filter(e=>e.alert)
  el('notice').textContent=due.length?t('Reminder · ','অনুস্মারক · ')+due.map(e=>nameOf(e.id)+' · '+(e.exam?t('Exam','পরীক্ষা'):t('Apply by','আবেদনের শেষ সময়'))+' '+e.start.replace('T',' ')+(e.changed?t(' · Revised',' · পরিবর্তিত'):'')).join(' / '):''
  if(location.protocol==='file:') el('notice').textContent=t('Offline catalogue · Run Start-Demo.cmd for saved plans.','অফলাইন তালিকা · পরিকল্পনা সংরক্ষণ করতে Start-Demo.cmd চালু করুন।')
  const saved=programmes.filter(p=>planner.get(p[0]).saved)
  const count=saved.reduce((n,p)=>n+[1,2,4].filter(bit=>planner.get(p[0]).tasks&bit).length,0)
  el('summary').textContent=saved.length+t(' saved · ',' পছন্দ · ')+count+'/'+saved.length*3+t(' tasks done',' কাজ সম্পন্ন')
  const result=el('result')
  result.replaceChildren()
  if(view===3){
    if(events.length) calendar(result,events)
    for(const e of events){
      if(selectedDay && !e.start.startsWith(selectedDay)) continue
      const a=add(result,'article')
      add(a,'small',(e.exam?t('Exam','পরীক্ষা'):t('Application closes','আবেদনের শেষ সময়'))+' · '+e.start.replace('T',' ')+(e.exam?'–'+e.end.slice(11):''))
      add(a,'h2',nameOf(e.id))
      add(a,'div',t('Sample notice','নমুনা বিজ্ঞপ্তি')+' · '+e.id+' / v'+e.revision+' · '+t('Reviewed','পর্যালোচনা')+' '+e.reviewed.slice(0,10),'meta')
      if(e.changed) add(a,'div',t('Revised time · use this version','সময় পরিবর্তিত · এই সংস্করণটি দেখুন'))
      add(a,'strong',e.expired?t('Closed','শেষ'):e.conflict?t('Exam time conflict','পরীক্ষার সময়ের সংঘাত'):t('Upcoming','আসন্ন'))
    }
  }else{
    for(const p of (view?saved:programmes)){
      const id=p[0],item=planner.get(id)
      if(!view && ((el('university').value && el('university').value!==p[1]) || !p.slice(1).join(' ').toLowerCase().includes(el('query').value.trim().toLowerCase()))) continue
      const a=add(result,'article')
      add(a,'small',p[bn?2:1])
      const row=add(a,'div','','row')
      add(row,'h2',nameOf(id))
      if(view!==2 && location.protocol!=='file:' && !serverDown){
        const button=add(row,'button',item.saved?t('Remove','সরান'):t('+ Shortlist','+ পছন্দ'), 'secondary')
        button.id='save-'+id
        button.setAttribute('aria-label',button.textContent+' '+nameOf(id))
        button.onclick=()=>planner.change(id,{saved:!item.saved})
      }
      const notice=effectiveNotices(demoDay+'T09:00').find(s=>s[0]===id)
      add(a,'div',notice?t('Apply by ','শেষ সময় ')+notice[1].replace('T',' ')+' · '+t('Dhaka','ঢাকা'):t('Date under review','তারিখ পর্যালোচনাধীন'),'meta')
      if(view===2) track(a,id)
      else requirements(a,id)
    }
  }
  if(!result.childElementCount) add(result,'div',view?t('No saved programmes. Sign in and shortlist a programme in Explore.','তালিকা খালি। লগইন করে প্রোগ্রাম পছন্দ করুন।'):t('No matches. Try another name or university.','কোনো ফলাফল নেই। অন্য নাম বা বিশ্ববিদ্যালয় বেছে নিন।'),'block')
}
el('lang').onclick=()=>{bn=!bn;el('planFeedback').textContent='';controls();render()}
el('theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark')
  try{localStorage.setItem('probesh-theme',dark?'dark':'light')}catch{}
  controls()
}
try{document.documentElement.classList.toggle('dark',localStorage.getItem('probesh-theme')==='dark')}catch{}
for(const input of inputs) input.oninput=()=>{if(checked){checked=false;render()}}
el('query').oninput=render
el('university').onchange=render
el('check').onclick=()=>{
  checked=true
  if(view>1){view=0;controls()}
  render()
  el('result').scrollIntoView({block:'nearest'})
}
controls()
render()
if(location.hostname==='127.0.0.1' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{})
