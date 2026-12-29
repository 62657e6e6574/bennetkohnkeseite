import {createHash} from 'node:crypto'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {build} from 'vite'

// Only site content counts. Exclude the ledger, build output and local metadata.
function contents(dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=dir+'/'+entry.name
    if(entry.name.startsWith('.'))return []
    return entry.isDirectory()?contents(path):[path]
  })
}
const hash=createHash('sha256')
for(const path of ['index.html',...contents('src'),...contents('functions'),...contents('public')].sort()){
  const data=readFileSync(path)
  hash.update(JSON.stringify([path,data.length])).update(data)
}
const digest=hash.digest('hex')
const file='editions.json'
const original=readFileSync(file,'utf8')
const editions=JSON.parse(original)
const last=editions.at(-1)
const major=process.argv.includes('--major')
if(last.digest!==digest){
  let [a,b,c]=last.version.split('.').map(Number)
  if(major){a++;b=0;c=0}
  else if(++c===100){b++;c=0}
  const version=[a,String(b).padStart(2,'0'),String(c).padStart(2,'0')].join('.')
  const change=process.argv.slice(2).filter(arg=>arg!=='--major').join(' ') || 'Website aktualisiert'
  editions.push({version,change,digest})
  writeFileSync(file,'[\n'+editions.map(e=>'  '+JSON.stringify(e)).join(',\n')+'\n]\n')
}
try{
  await build({base:'./'})
  console.log('Auflage',editions.at(-1).version)
}catch(error){
  if(last.digest!==digest)writeFileSync(file,original)
  throw error
}
