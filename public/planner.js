const planner=(()=>{
  let records=new Map(), connected=false, generation=0, pending=false
  function signout(){
    selectedDay=''
    generation++
    connected=false
    pending=false
    records.clear()
    el('planFeedback').textContent=''
  }
  async function connect(){
    signout()
    const attempt=generation
    const response=await fetch('/api/v1/me/plan',{signal:AbortSignal.timeout(8000)})
    if(!response.ok) throw response.status
    const rows=await response.json()
    if(attempt!==generation) return
    records=new Map(rows.map(r=>[r.programme,r]))
    connected=true
    render()
  }
  const get=id=>records.get(id)??{programme:id,saved:false,tasks:0,lead:-1,revision:0}
  async function change(id,patch){
    const feedback=el('planFeedback')
    if(!connected){
      feedback.textContent=t('Sign in to save your shortlist.','তালিকা সংরক্ষণ করতে লগইন করুন।')
      if(!el('account').hidden) el('ticket').focus()
      return
    }
    if(pending){render();return}
    const attempt=generation
    pending=true
    feedback.textContent=t('Saving…','সংরক্ষণ হচ্ছে…')
    const focused=document.activeElement?.id
    try{
      const response=await fetch('/api/v1/me/plan',{method:'PUT',headers:{'X-Probesh':'1','Content-Type':'application/json'},
        body:JSON.stringify({...get(id),...patch}),signal:AbortSignal.timeout(8000)})
      if(!response.ok) throw response.status
      const row=await response.json()
      if(attempt!==generation) return
      records.set(id,row)
      feedback.textContent=t('Plan saved','পরিকল্পনা সংরক্ষিত হয়েছে')
    }catch(error){
      if(attempt!==generation) return
      if(error===401){location.reload();return}
      feedback.textContent=error===409?t('Another tab changed this plan. Reload before editing.','অন্য ট্যাবে পরিবর্তন হয়েছে। পৃষ্ঠা রিলোড করুন।'):t('Save failed. Check the connection and retry.','সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
    }finally{
      if(attempt===generation){
        pending=false
        render()
        if(focused) el(focused)?.focus({preventScroll:true})
      }
    }
  }
  return {connect,signout,change,get,events:()=>timeline(records,demoDay+'T09:00')}
})()
