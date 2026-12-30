import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import {data,backups,get,set,root} from './store.mjs'
export function list(){
 return fs.readdirSync(backups).filter(n=>/^Grace-[\dT_-]+\.zip$/.test(n)).sort().reverse().map(name=>{
  const st=fs.statSync(join(backups,name))
  return {name,date:st.mtime.toISOString(),size:st.size}
 })
}
let active
export function archive(){
 if(active)return active
 const revision=get('dirty')||'0',path=join(backups,'Grace-'+new Date().toISOString().slice(0,23).replace(/[:.]/g,'-')+'.zip')
 active=promisify(execFile)(process.env.PYTHON||'python',[join(root,'tools','archive.py'),'backup',data,path+'.tmp'],{windowsHide:true}).then(()=>{
  fs.renameSync(path+'.tmp',path)
  set('archived',revision)
  for(const old of list().slice(8))fs.unlinkSync(join(backups,old.name))
 }).finally(()=>{active=null;fs.rmSync(path+'.tmp',{force:true})})
 return active
}
export function automatic(){
 const last=list()[0]
 if(!last||Date.now()-Date.parse(last.date)>86400000||get('archived')!==(get('dirty')||'0'))archive().catch(e=>console.error('Sauvegarde impossible. Vérifier Python et l’espace libre.',e.code))
}
