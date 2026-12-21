type Run=(sql:string,args:unknown[])=>Promise<{rows:unknown[]}>

// The API's first SQL bind for all profile/plan operations is the session digest.
// The caller must hold a transaction on one connection. The setting expires at commit.
export async function scoped(run:Run,sql:string,args:unknown[]){
  const key=args[0]
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)) throw Error('missing scope')
  await run("SELECT set_config('probesh.session_digest',$1,true)",[key])
  return run(sql,args)
}

export const checkRuntime=`SELECT
  pg_has_role(current_user,'probesh_api','USAGE')
  AND NOT pg_has_role(current_user,'probesh_cleanup','USAGE')
  AND row_security_active('public.profiles')
  AND row_security_active('public.plans')
  AND NOT has_table_privilege(current_user,'public.students','INSERT')
  AND NOT has_schema_privilege(current_user,'public','CREATE')
  AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
  AS safe FROM pg_roles WHERE rolname=current_user`
