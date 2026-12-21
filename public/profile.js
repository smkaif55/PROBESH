if(location.protocol==='http:' && location.hostname==='127.0.0.1'){
  let active=false, busy=false, message=''
  let expires=0, expiryTimer, generation=0
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('probesh-local-session'):null
  const ticket=el('ticket')
  const fields=['ssc','hsc','math']
  el('account').hidden=false
  function connection(down){
    serverDown=down
    el('account').hidden=down
    el('disconnected').hidden=!down
    render()
  }
  function draw(){
    el('retry').disabled=busy
    el('prompt').textContent=t('Optional demo sign-in · Paste the terminal ticket','ডেমোতে লগইন করতে টার্মিনালের টিকিট দিন')
    el('signin').hidden=active
    el('logout').hidden=el('save').hidden=!active
    el('logout').textContent=t('Sign out','লগআউট')
    el('login').textContent=t('Sign in','লগইন')
    el('save').textContent=t('Save grades','গ্রেড সংরক্ষণ করুন')
    el('status').textContent=active?t('Demo profile · Data clears on server restart','ডেমো প্রোফাইল · সার্ভার পুনরায় চালু হলে তথ্য মুছে যাবে'):''
    const notices={
      wait:t('Working…','অপেক্ষা করুন…'),
      invalid:t('Enter SSC and HSC grades from 0 to 5. Maths is optional.','০ থেকে ৫ এর মধ্যে এসএসসি ও এইচএসসি গ্রেড দিন। গণিত ঐচ্ছিক।'),
      saved:t('Grades saved','গ্রেড সংরক্ষিত হয়েছে'),
      changed:t('Unsaved changes','পরিবর্তন সংরক্ষণ করা হয়নি'),
      denied:t('Ticket or session expired or invalid. Press Enter in the terminal for a new ticket.','টিকিট বা সেশন অকার্যকর। নতুন টিকিটের জন্য টার্মিনালে এন্টার চাপুন।'),
      limit:t('Too many requests. Retry in one minute.','এক মিনিট পর আবার চেষ্টা করুন।'),
      failed:t('Request failed. Check the demo server and retry.','ডেমো সার্ভার পরীক্ষা করে আবার চেষ্টা করুন।'),
      out:t('Signed out','লগআউট হয়েছে')
    }
    el('feedback').textContent=notices[busy?'wait':message]||''
    for(const control of [...inputs,ticket,el('login'),el('logout'),el('save'),el('check')]) control.disabled=busy
  }
  function clear(){
    generation++
    clearTimeout(expiryTimer)
    expires=0
    ticket.value=''
    active=false
    planner.signout()
    for(const input of inputs) input.value=''
    checked=false
    render()
  }
  function expire(){
    clear()
    message='denied'
    draw()
  }
  if(channel) channel.onmessage=()=>{
    clear()
    message='out'
    draw()
  }
  window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
  window.addEventListener('pagehide',()=>{clear()})
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && active && expires && Date.now()>=expires) expire()
  })
  async function request(path,method='GET',headers={},body){
    const epoch=generation
    const started=Date.now()
    const res=await fetch('/api/v1/'+path,{method,headers:{'X-Probesh':'1',...headers},body,signal:AbortSignal.timeout(8000)})
    if(!res.ok) throw res.status
    const data=await res.json()
    if(epoch!==generation) throw 'stale'
    if(path==='me/profile' && method==='GET'){
      const ttl=Number(res.headers.get('X-Session-Seconds'))
      if(!Number.isFinite(ttl)||ttl<=0) throw 401
      expires=started+ttl*1000
      clearTimeout(expiryTimer)
      expiryTimer=setTimeout(expire,Math.max(0,expires-Date.now()))
    }
    return data
  }
  async function run(action){
    if(busy) return
    busy=true
    message=''
    draw()
    try{
      if(action==='logout'){
        await request('logout','POST')
        channel?.postMessage('changed')
        clear()
        message='out'
      }else if(action==='save'){
        const values=inputs.map(input=>input.value.trim().replace(/[০-৯]/g,d=>String(d.charCodeAt(0)-0x9e6)))
        if(values.some((v,i)=>!(i===2 && !v) && (!/^[0-5](?:\.\d{1,2})?$/.test(v)||Number(v)>5))){
          message='invalid'
          return
        }
        const data=Object.fromEntries(fields.map((key,i)=>[key,values[i]?Math.round(Number(values[i])*100):null]))
        await request('me/profile','PUT',{'Content-Type':'application/json'},JSON.stringify(data))
        message='saved'
      }else{
        if(action==='login'){
          const token=ticket.value.trim()
          ticket.value=''
          if(!/^[a-f0-9]{64}$/.test(token)) throw 401
          await request('login','POST',{Authorization:'Bearer '+token})
          channel?.postMessage('changed')
          active=true
        }
        const profile=await request('me/profile')
        if(serverDown) connection(false)
        active=true
        fields.forEach((key,i)=>{inputs[i].value=profile[key]==null?'':(profile[key]/100).toFixed(2)})
        await planner.connect()
        checked=false
        render()
      }
    }catch(error){
      if(error==='stale') return
      if(error===401){
        if(serverDown) connection(false)
        if(active) clear()
        message=action==='restore'?'':'denied'
      }else if(action==='restore' && !active && (error instanceof TypeError || error?.name==='TimeoutError')){
        connection(true)
      }else message=error===429?'limit':'failed'
    }finally{busy=false;draw()}
  }
  for(const action of ['login','save','logout']) el(action).onclick=()=>run(action)
  el('retry').onclick=()=>run('restore')
  ticket.onkeydown=e=>{if(e.key==='Enter') run('login')}
  el('lang').addEventListener('click',draw)
  for(const input of inputs) input.addEventListener('input',()=>{message=active?'changed':'';draw()})
  run('restore')
}else el('account').hidden=true
