import {createRemoteJWKSet,jwtVerify,errors,type JWTVerifyGetKey} from 'jose'

export function verifier(keys:JWTVerifyGetKey,issuer:string,audience:string,client:string){
  return async (token:string)=>{
    try {
      const {payload:p}=await jwtVerify(token,keys,{
        issuer,audience,algorithms:['RS256'],typ:'at+jwt',
        requiredClaims:['exp','iat','sub','jti','client_id'],maxTokenAge:'30m'
      })
      if(p.client_id!==client || typeof p.sub!=='string' || !p.sub ||
         typeof p.jti!=='string' || !p.jti || !Number.isSafeInteger(p.exp) ||
         typeof p.scope!=='string' || !p.scope.split(' ').includes('probesh:profile')) return null
      return {issuer,subject:p.sub,expires:p.exp!,id:p.jti}
    } catch(error){
      if(error instanceof errors.JOSEError) return null
      throw error
    }
  }
}
export function configuredVerifier(){
  const {AUTH_ISSUER:issuer,AUTH_AUDIENCE:audience,AUTH_CLIENT_ID:client,AUTH_JWKS_URL:url}=process.env
  if(!issuer || !audience || !client || !url ||
    [issuer,url].some(v=>new URL(v).protocol!=='https:')) throw Error('Missing or invalid managed identity configuration')
  return verifier(createRemoteJWKSet(new URL(url),{timeoutDuration:3000}),issuer,audience,client)
}
