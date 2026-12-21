const demoDay = '2026-12-21'
const programmes = [
  ['delta-cs','Delta Demo University','ডেল্টা ডেমো বিশ্ববিদ্যালয়','Computer Science','কম্পিউটার বিজ্ঞান'],
  ['river-econ','River Demo University','রিভার ডেমো বিশ্ববিদ্যালয়','Economics','অর্থনীতি'],
  ['river-lit','River Demo University','রিভার ডেমো বিশ্ববিদ্যালয়','Literature','সাহিত্য']
]
const snapshots = [
  ['delta-cs',1,'2026-11-01',[3,3.5,3]],
  ['delta-cs',2,'2026-12-15',[3,3.5,4]],
  ['river-econ',1,'2026-11-01',[3,3.5]],
  ['river-lit',1,'2026-11-01',[2.5,3]]
].map(([id,version,start,min]) => Object.freeze({
  id,version,start,end:'2027-01-01',min:Object.freeze(min),
  evidence:'DEMO/'+id+'/'+version
}))
Object.freeze(snapshots)
if (typeof module !== 'undefined') module.exports = {snapshots,demoDay}
