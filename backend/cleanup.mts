export async function cleanup(run:(sql:string)=>Promise<unknown>){
  for(const table of ['sessions','login_tickets','redeemed_tokens']){
    await run(`DELETE FROM ${table} WHERE digest IN
      (SELECT digest FROM ${table} WHERE expires_at<=now() ORDER BY expires_at LIMIT 500)`)
  }
}
export const checkCleanup=`SELECT
  pg_has_role(current_user,'probesh_cleanup','USAGE')
  AND NOT pg_has_role(current_user,'probesh_api','USAGE')
  AND NOT has_column_privilege(current_user,'public.sessions','student_id','SELECT')
  AND NOT has_column_privilege(current_user,'public.login_tickets','student_id','SELECT')
  AND NOT has_any_column_privilege(current_user,'public.profiles','SELECT')
  AND NOT has_any_column_privilege(current_user,'public.plans','SELECT')
  AND NOT has_schema_privilege(current_user,'public','CREATE')
  AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
  AS safe FROM pg_roles WHERE rolname=current_user`

