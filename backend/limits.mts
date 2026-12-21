export function limiter(max:number, now=Date.now) {
  const counts=new Map<string,number>()
  let reset=now()+60000
  return (key:string)=>{
    const time=now()
    if(time>=reset){
      counts.clear()
      reset=time+60000
    }
    const count=counts.get(key)??0
    if(count>=max || (count===0 && counts.size>=4096)) return Math.ceil((reset-time)/1000)
    counts.set(key,count+1)
    return 0
  }
}
