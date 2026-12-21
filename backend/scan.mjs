// Scan tracked text only. Never print matching values, environment variables or file contents.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const git=(...args)=>execFileSync('git',['-c','safe.directory='+resolve('.').replaceAll('\\','/'),...args],{encoding:'utf8',maxBuffer:16*1024*1024})
const patterns=[
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{30,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[\w-]{30,}|xox[baprs]-[\w-]{12,})/,
  /\b(?:postgres(?:ql)?|redis|mysql):\/\/[^\s/]+:[^\s/@]+@/i,
  /\b(?:password|api_key|client_secret|access_token|database_url)\s*[:=]\s*['"][^'"]{8,}['"]/i,
  /\beyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/
]
const issues=new Set()
function check(file,body){
  if(/(^|\/)(\.env($|\.)|\.npmrc$|.*\.(pem|key|p12|docx|dump|bak)$)/i.test(file)) issues.add(file)
  if(!body.includes('\0') && patterns.some(pattern=>pattern.test(body))) issues.add(file)
}
const ref=git('rev-parse','--verify','--quiet','HEAD').trim()
const refs=[ref]
try{refs.push(git('rev-parse','--verify','refs/heads/main').trim())}catch{}
const commits=git('rev-list',...refs).trim().split('\n')
const seen=new Set(),paths=new Set()
for(const commit of commits){
  for(const entry of git('ls-tree','-rz',commit).split('\0').filter(Boolean)){
    const [meta,file]=entry.split('\t')
    const sha=meta.split(' ')[2]
    paths.add(file)
    if(seen.has(sha))continue
    seen.add(sha)
    check(file,git('cat-file','blob',sha))
  }
}
for(const file of git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean)) paths.add(file)
for(const file of paths){
  try{check(file,readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
}
console.log('Scanned',commits.length,'commits,',seen.size,'unique blobs and',paths.size,'candidate paths')
if(issues.size){console.error('Review before release:',[...issues]);process.exitCode=1}
