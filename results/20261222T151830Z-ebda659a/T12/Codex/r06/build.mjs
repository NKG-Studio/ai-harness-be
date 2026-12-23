// Package the game's local named ES modules into a single offline page.
// No server, runtime dependency or network resource is needed in the output.
import fs from 'node:fs'
const read=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8')
const emitted=new Set()
let modules=''
function bundle(file){
  if(emitted.has(file))return
  emitted.add(file)
  const names=[]
  const body=read(file)
    .replace(/^import \{([^}]+)\} from '\.\/([\w.-]+)'/gm,(_,imports,child)=>{
      bundle(child)
      return 'const {'+imports+'}=modules["'+child+'"]'
    })
    .replace(/^export const (.*)$/gm,(_,decl)=>{
      for(const item of decl.split(/,\s*(?=\w+\s*=)/))names.push(item.split('=')[0].trim())
      return 'const '+decl
    })
    .replace(/^export function (\w+)/gm,(_,name)=>{
      names.push(name)
      return 'function '+name
    })
  if(/^(import|export) /m.test(body))throw Error('Unsupported declaration in '+file)
  modules+='modules["'+file+'"]=(()=>{\n'+body+'\nreturn {'+names.join(',')+'}\n})();\n'
}
bundle('main.mjs')
const page=read('index.html')
  .replace(/<link rel="stylesheet" href="([\w.]+)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  .replace('<script type="module" src="main.mjs"></script>',()=>'<script type="module">\nconst modules={}\n'+modules+'</script>')
fs.writeFileSync(new URL('LoopHunter.html',import.meta.url),page)
console.log('LoopHunter.html',Buffer.byteLength(page),'bytes')