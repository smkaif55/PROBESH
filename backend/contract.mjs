// Generate the checked-in OpenAPI document with node backend/contract.mjs.
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const closed=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const grade={type:'integer',minimum:0,maximum:500}
const optional={...grade,type:['integer','null']}
const plan={programme:{enum:['delta-cs','river-econ','river-lit']},saved:{type:'boolean'},
  tasks:{type:'integer',minimum:0,maximum:7,description:'Bit flags for requirements, documents and manual submission record'},
  lead:{enum:[-1,0,1,5,10],description:'Reminder lead in Dhaka calendar days. Minus one disables reminders.'}}
const revision={type:'integer',minimum:1,maximum:2147483647}
const planRow=closed({...plan,revision})
const schemas={
  Profile:closed({ssc:optional,hsc:optional,math:optional}),
  Grades:closed({ssc:grade,hsc:grade,math:optional},['ssc','hsc']),
  GradeResult:closed({ssc:grade,hsc:grade,math:optional}),
  Plan:planRow,
  Plans:{type:'array',maxItems:3,items:planRow},
  Change:closed({...plan,revision:{type:'integer',minimum:0,maximum:2147483646}}),
  Error:closed({error:{type:'string',pattern:'^[a-z_]+$'}}),
  Alive:closed({alive:{const:true}}),
  Login:closed({authenticated:{const:true}}),
  Logout:closed({authenticated:{const:false}})
}
const content=name=>({'application/json':{schema:{$ref:'#/components/schemas/'+name}}})
const session=[{session:[]},{bearer:[]}]
const csrf=['Origin','X-Probesh'].map(name=>({in:'header',name,required:true,schema:name==='Origin'?{type:'string'}:{const:'1'}}))
const operation=(summary,result,security=session,request,parameters=[])=>({
  summary,security,parameters,
  ...(request?{requestBody:{required:true,content:content(request)}}:{}),
  responses:{200:{description:'Success',content:content(result)},default:{description:'Rejected or temporarily unavailable. A stale plan returns 409. A quota returns 429 with Retry-After.',content:content('Error')}}
})
export const spec={
  openapi:'3.1.0',info:{title:'PROBESH local API',version:'1.0.0',description:'Grades use hundredths. Cookie writes require the exact same Origin and X-Probesh set to 1. Requests are limited to 512 bytes.'},
  servers:[{url:'http://127.0.0.1:3100/api/v1'}],
  components:{schemas,securitySchemes:{session:{type:'apiKey',in:'cookie',name:'probesh'},bearer:{type:'http',scheme:'bearer'}}},
  paths:{
    '/health':{get:operation('Process liveness','Alive',[])},
    '/login':{post:operation('Exchange a one-time ticket or managed token for a cookie','Login',[{bearer:[]}],undefined,csrf)},
    '/logout':{post:operation('Revoke the session','Logout',session,undefined,csrf)},
    '/me/profile':{get:operation('Read own grades','Profile'),put:operation('Replace grades, clearing maths if omitted','GradeResult',session,'Grades')},
    '/me/plan':{get:operation('Read own saved and hidden records','Plans'),put:operation('Change one record using its last revision or zero for a new record','Plan',session,'Change')}
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeFile(new URL('./openapi.json',import.meta.url),JSON.stringify(spec,null,2)+'\n')
