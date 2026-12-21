// All timestamps below are fictional Asia/Dhaka wall times.
const schedule=[
  ['delta-cs','2026-12-22T17:00','2027-01-05T10:00','2027-01-05T12:00'],
  ['river-econ','2026-12-26T16:00','2027-01-05T11:00','2027-01-05T13:00'],
  ['river-lit','2026-12-31T12:00','2027-01-07T09:00','2027-01-07T11:00']
]
function timeline(plans,now){
  const entries=schedule.filter(([id])=>plans.get(id)?.saved)
  return entries.flatMap(([id,due,start,end])=>{
    const lead=plans.get(id).lead
    return [{id,start:due,end:due,exam:false},{id,start,end,exam:true}].map(event=>{
      const days=(Date.parse(event.start.slice(0,10))-Date.parse(now.slice(0,10)))/86400000
      const conflict=event.exam && entries.some(([other,,from,to])=>other!==id && start<to && end>from)
      return {...event,conflict,expired:event.end<=now,alert:lead>=0 && days<=lead && now<event.start}
    })
  }).sort((a,b)=>a.start.localeCompare(b.start))
}
if(typeof module!=='undefined') module.exports=timeline
