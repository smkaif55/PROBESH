// All timestamps below are fictional Asia/Dhaka wall times.
// id, deadline, exam start/end, notice revision, reviewed at, optional withdrawal.
const notices=[
  ['delta-cs','2026-12-23T17:00','2027-01-05T10:00','2027-01-05T12:00',1,'2026-12-01T08:00'],
  ['delta-cs','2026-12-22T17:00','2027-01-05T10:00','2027-01-05T12:00',2,'2026-12-21T08:00'],
  ['river-econ','2026-12-26T16:00','2027-01-05T11:00','2027-01-05T13:00',1,'2026-12-21T08:00'],
  ['river-lit','2026-12-31T12:00','2027-01-07T09:00','2027-01-07T11:00',1,'2026-12-21T08:00']
]
function effectiveNotices(now,records=notices){
  const current=new Map()
  for(const row of records){
    const [id,,,,revision,reviewed]=row
    if(reviewed>now || !Number.isInteger(revision) || revision<1) continue
    const prior=current.get(id)
    if(!prior || revision>prior[4]) current.set(id,row)
    else if(revision===prior[4] && JSON.stringify(row)!==JSON.stringify(prior)){
      current.set(id,[id,null,null,null,revision,reviewed,true])
    }
  }
  return [...current.values()].filter(row=>!row[6] && row[2]<row[3])
}
function timeline(plans,now,records=notices){
  const entries=effectiveNotices(now,records).filter(([id])=>plans.get(id)?.saved)
  return entries.flatMap(([id,due,start,end,revision,reviewed])=>{
    const lead=plans.get(id).lead
    const older=records.filter(row=>row[0]===id && row[4]<revision && row[5]<=now).sort((a,b)=>b[4]-a[4])[0]
    return [{id,start:due,end:due,exam:false},{id,start,end,exam:true}].map(event=>{
      const days=(Date.parse(event.start.slice(0,10))-Date.parse(now.slice(0,10)))/86400000
      const conflict=event.exam && entries.some(([other,,from,to])=>other!==id && start<to && end>from)
      const changed=Boolean(older && (event.exam ? older[2]!==start||older[3]!==end : older[1]!==due))
      const upcoming=now<event.start
      return {...event,revision,reviewed,changed,conflict,expired:event.end<=now,
        alert:lead>=0 && upcoming && (days<=lead || changed)}
    })
  }).sort((a,b)=>a.start.localeCompare(b.start))
}
if(typeof module!=='undefined') module.exports=timeline
