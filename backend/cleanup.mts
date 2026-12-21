export async function cleanup(run:(sql:string)=>Promise<unknown>){
  for(const table of ['sessions','login_tickets','redeemed_tokens']){
    await run(`DELETE FROM ${table} WHERE digest IN
      (SELECT digest FROM ${table} WHERE expires_at<=now() ORDER BY expires_at LIMIT 500)`)
  }
}
