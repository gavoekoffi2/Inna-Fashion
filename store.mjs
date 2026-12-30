import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import {join,resolve,sep} from 'node:path'
import fs from 'node:fs'
import {homedir} from 'node:os'
export const root=import.meta.dirname
export const data=resolve(process.env.GRACE_DATA || (process.platform==='win32'?'D:/Grace-Prive/maison':join(homedir(),'.grace-fashion')))
if((data+sep).toLowerCase().startsWith((root+sep).toLowerCase()))throw Error('Choisir un stockage privé hors du dépôt.')
export const mediaDir=join(data,'media'), backups=join(data,'backups'), passfile=join(data,'Premier accès.txt')
for(const d of [data,mediaDir,backups])fs.mkdirSync(d,{recursive:true,mode:0o700})
export const db=new DatabaseSync(join(data,'atelier.sqlite'))
db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT NOT NULL); CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,kind TEXT NOT NULL,json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,json TEXT NOT NULL)')
export const get=k=>db.prepare('SELECT v FROM config WHERE k=?').get(k)?.v
export function set(k,v){db.prepare('INSERT OR REPLACE INTO config VALUES(?,?)').run(k,String(v))}
export const token=()=>randomBytes(32).toString('base64url')
export const digest=s=>createHash('sha256').update(s).digest('hex')
export function tx(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const x=fn();db.exec('COMMIT');return x}catch(e){db.exec('ROLLBACK');throw e}
}
export const fail=(status,message)=>{throw Object.assign(Error(message),{codeHTTP:status})}
const hash=(pwd,salt)=>scryptSync(pwd,salt,64,{N:65536,r:8,p:1,maxmem:128*1024*1024})
export function changePassword(pwd){
 const salt=token()
 set('auth',salt+'.'+hash(pwd,salt).toString('hex'))
}
export function checkPassword(pwd){
 if(typeof pwd!=='string'||pwd.length>256)return false
 const [salt,h]=get('auth').split('.')
 return timingSafeEqual(hash(pwd,salt),Buffer.from(h,'hex'))
}
if(!get('auth')){
 const p=randomBytes(18).toString('base64url')
 fs.writeFileSync(passfile,'Grâce Fashion | Accès confidentiel à /atelier\n\n'+p+'\n\nRemplacez ce mot de passe dans les réglages de l’atelier. Ce fichier sera alors supprimé.\n',{mode:0o600,flag:'wx'})
 changePassword(p)
}
export const all=kind=>db.prepare('SELECT json FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(r=>JSON.parse(r.json))
export const record=(kind,id)=>typeof id==='string'?JSON.parse(db.prepare('SELECT json FROM records WHERE kind=? AND id=?').get(kind,id)?.json||'null'):null
export const file=id=>typeof id==='string'?JSON.parse(db.prepare('SELECT json FROM files WHERE id=?').get(id)?.json||'null'):null
export const saveFile=m=>db.prepare('INSERT OR REPLACE INTO files VALUES(?,?)').run(m.id,JSON.stringify(m))
export function put(kind,body,existing=null){
 const now=new Date().toISOString()
 const obj={...body,id:existing?.id||randomUUID(),rev:(existing?.rev||0)+1,createdAt:existing?.createdAt||now,updatedAt:now}
 db.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run(obj.id,kind,JSON.stringify(obj))
 set('dirty',token())
 return obj
}
export function current(kind,id,rev){
 const old=record(kind,id)
 if(!old)fail(404,'Fiche introuvable.')
 if(old.rev!==rev)fail(409,'Cette fiche a changé. Rechargez la page avant de continuer.')
 return old
}
export const categories=['Mariage','Dot et cérémonies','Ensembles coordonnés','Robes de soirée','Femme','Homme','Enfant','Sacs','Coiffes','Accessoires','À vérifier','Défilé','Maison']
export function save(kind,b,old=null){
 if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Fiche invalide.')
 const key=kind==='clients'?'name':'title'
 if(typeof b[key]!=='string'||!b[key].trim()||b[key].length>200)fail(400,'Vérifiez le nom ou le titre.')
 if(kind==='orders'&&!record('clients',b.clientId))fail(400,'Choisissez une fiche client.')
 if(kind==='orders' && ([b.total,...(b.payments||[]).map(x=>x.amount)].some(v=>v!=null&&(!Number.isFinite(Number(v))||v<0))))fail(400,'Montant incorrect.')
 if(!Array.isArray(b.media||[]))fail(400,'Liste de médias invalide.')
 const media=(b.media||[]).map(x=>{
  const m=file(x.id),target=kind==='creations'?'catalogue':'private'
  if(!m||m.scope&&m.scope!==target)fail(400,'Média privé ou inconnu.')
  if(!m.scope)saveFile({...m,scope:target})
  return {id:m.id,type:m.type}
 })
 if(kind==='creations'){
  if(!categories.includes(b.category)||!Array.isArray(b.tags||[])||b.tags?.some(t=>!categories.includes(t)))fail(400,'Sélectionnez une catégorie.')
  if(b.published && (!media.length||b.category==='À vérifier'))fail(400,'Vérifiez la catégorie et ajoutez un visuel avant publication.')
  const cover=media.find(x=>x.id===b.cover)?.id||media[0]?.id
  const special=old?.kind||'piece'
  if(b.published&&special==='portrait'&&!media.some(m=>m.type==='image'))fail(400,'Le portrait doit inclure une photo.')
  if(b.published&&special==='film'&&!media.some(m=>m.type==='video'))fail(400,'Ajoutez un film.')
  return put(kind,{title:b.title.trim(),description:String(b.description||'').slice(0,2000),category:b.category,tags:b.tags||[],media,cover,kind:special,featured:b.featured===true,published:b.published===true},old)
 }
 return put(kind,{...b,media},old)
}
export const catalogue=()=>all('creations').filter(c=>c.published).map(({id,category,tags,title,description,kind,media,cover,featured})=>({id,category,tags,title,description,kind,media:media.map(m=>({...m,hero:!!file(m.id)?.hero,mobile:!!file(m.id)?.mobile,poster:m.type==="video"&&!!file(m.id)?.thumb})),cover,featured}))


