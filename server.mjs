import express from 'express'
import helmet from 'helmet'
import multer from 'multer'
import {join} from 'node:path'
import fs from 'node:fs'
import {root,mediaDir,passfile,backups,get,set,token,digest,tx,checkPassword,changePassword,all,current,put,save,fail,file,catalogue,record} from './store.mjs'
import {ingest} from './media.mjs'
import {automatic,archive,list} from './archive.mjs'

const app=express(), port=Number(process.env.PORT||3727), local='http://127.0.0.1:'+port
const origin=process.env.GRACE_ORIGIN||local
if(origin!==local && (new URL(origin).origin!==origin||!origin.startsWith('https://')))throw Error('GRACE_ORIGIN doit être une origine HTTPS sans barre finale.')
const secure=origin!==local, cookie='gf_'+port
const sessions=new Map(), attempts=new Map(), web=join(root,'web')
const used=()=>Number(get('used')||0)
function throttle(req,action,limit,seconds=600){
 const key=action+req.ip
 let a=attempts.get(key)
 if(!a||Date.now()>=a.until){a={count:0,until:Date.now()+seconds*1000};attempts.set(key,a)}
 if(++a.count>limit)fail(429,'Trop de tentatives. Réessayez un peu plus tard.')
}
function prune(){
 for(const [k,s] of sessions)if(s.expires<Date.now())sessions.delete(k)
 for(const [k,a] of attempts)if(a.until<Date.now())attempts.delete(k)
}
setInterval(prune,60000).unref()
app.disable('x-powered-by')
app.use(helmet({contentSecurityPolicy:{directives:{'default-src':["'self'"],'style-src':["'self'"],'img-src':["'self'",'blob:','data:'],'media-src':["'self'",'blob:'],'form-action':["'self'"],'frame-ancestors':["'none'"],'upgrade-insecure-requests':secure?[]:null}},strictTransportSecurity:secure?undefined:false}))
app.use((req,res,next)=>{
 res.set('Cache-Control','private, no-store').set('X-Robots-Tag','noindex, nofollow, noarchive')
 if(req.headers.host!==new URL(origin).host)fail(403,'Adresse inconnue.')
 if(!['GET','HEAD'].includes(req.method)){
  if(req.headers.origin!==origin)fail(403,'Origine refusée.')
  if(!req.is('application/json')&&!req.is('multipart/form-data'))fail(415,'Format invalide.')
 }
 next()
})
app.use(express.json({limit:'512kb'}))
app.get('/fonts/:name',(req,res)=>{
 const map={'bodoni.woff2':'bodoni-moda/files/bodoni-moda-latin-standard-normal.woff2','italic.woff2':'bodoni-moda/files/bodoni-moda-latin-standard-italic.woff2','manrope.woff2':'manrope/files/manrope-latin-wght-normal.woff2'}
 if(!Object.hasOwn(map,req.params.name))fail(404,'Police inconnue.')
 res.set('Cache-Control','public,max-age=604800').sendFile(join(root,'node_modules/@fontsource-variable',map[req.params.name]))
})
app.get(['/','/demande','/ouverture','/atelier'],(req,res)=>res.sendFile(join(web,req.path==='/atelier'?'atelier.html':'index.html')))
app.use(express.static(web,{index:false,redirect:false,dotfiles:'deny'}))
app.get('/api/catalogue',(req,res)=>res.json(catalogue()))
app.get('/visuel/:id/:variant',(req,res)=>{
 const {id,variant}=req.params
 if(!catalogue().some(c=>c.media.some(m=>m.id===id)))fail(404,'Visuel indisponible.')
 const m=file(id)
 if(!m||m.scope!=='catalogue'||!['display','thumb','hero','mobile'].includes(variant))fail(404,'Visuel indisponible.')
 res.sendFile(join(mediaDir,m[variant]||m.display))
})
const single=limit=>multer({storage:multer.memoryStorage(),limits:{fileSize:limit*1024*1024,files:1,fieldSize:9000,fields:20}}).single('file')
app.post('/api/requests',(req,res,next)=>{throttle(req,'requests',10,3600);next()},single(16),async(req,res)=>{
 const b={}
 for(const key of ['name','phone','email','wish','occasion','date','colors','fabric','budget','measurements','availability','notes']){
  const v=req.body?.[key]
  b[key]=typeof v==='string'?v.trim():''
  if(b[key].length>(['name','phone','date','email'].includes(key)?150:3000))fail(400,'Un champ est trop long.')
 }
 if(!b.name||!b.wish||(!/^[+()\d.\s-]{6,40}$/.test(b.phone)&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)))fail(400,'Indiquez votre nom, un téléphone ou e-mail valide et la création souhaitée.')
 if(req.body?.website)fail(400,'Demande refusée.')
 if(req.body?.piece){
  const piece=record('creations',req.body.piece)
  if(piece?.published)b.notes='Modèle repéré : '+piece.title+'\n'+b.notes
 }
 b.media=req.file?[await ingest(req.file.buffer,{scope:'private'})]:[]
 put('requests',{...b,status:'new'})
 res.status(201).json({ok:true})
})
function ticket(req){
 const t=req.body?.token
 if(typeof t!=='string'||t.length!==43||used()>=3||get('ticket')!==digest(t))fail(410,'Lien inactif.')
 return used()+1
}
app.post('/api/open/check',(req,res)=>{throttle(req,'open',80);res.json({number:ticket(req)})})
app.post('/api/open/reveal',(req,res)=>{
 throttle(req,'open',80)
 if(req.body?.confirm!==true)fail(400,'Confirmation requise.')
 const number=tx(()=>{
  const n=ticket(req)
  set('used',n);set('ticket','');set('dirty',token())
  return n
 })
 res.json({number})
 automatic()
})
function password(req){
 throttle(req,'pass',12)
 if(!checkPassword(req.body?.password))fail(401,'Mot de passe incorrect.')
 attempts.delete('pass'+req.ip)
}
app.post('/api/login',(req,res)=>{
 password(req)
 const sid=token()
 sessions.set(sid,{csrf:token(),expires:Date.now()+43200000})
 res.cookie(cookie,sid,{httpOnly:true,sameSite:'strict',secure,maxAge:43200000,path:'/'})
 res.json({ok:true})
})
app.use('/api',(req,res,next)=>{
 const sid=(req.headers.cookie||'').split(/;\s*/).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
 const session=sessions.get(sid)
 if(!session||session.expires<Date.now())fail(401,'Connectez-vous à l’atelier.')
 if(!['GET','HEAD'].includes(req.method)&&req.headers['x-csrf']!==session.csrf)fail(403,'Rechargez votre session.')
 req.session=session;req.sid=sid
 next()
})
app.get('/api/atelier',(req,res)=>res.json({csrf:req.session.csrf,clients:all('clients'),orders:all('orders'),requests:all('requests'),creations:all('creations'),gift:{used:used()},formUrl:origin+'/demande',backups:list()}))
app.post('/api/logout',(req,res)=>{sessions.delete(req.sid);res.clearCookie(cookie,{path:'/'}).json({ok:true})})
app.post('/api/password',(req,res)=>{
 password(req)
 const p=req.body.newPassword
 if(typeof p!=='string'||p.trim().length<12||p.length>256||p===req.body.password)fail(400,'Choisissez un nouveau mot de passe de 12 à 256 caractères.')
 tx(()=>{changePassword(p);set('ticket','');set('dirty',token())})
 sessions.clear();sessions.set(req.sid,req.session)
 fs.rmSync(passfile,{force:true})
 res.json({ok:true})
})
app.post('/api/gift',(req,res)=>{
 password(req)
 if(req.body.expectedUsed!==undefined&&req.body.expectedUsed!==used())fail(409,'Le compteur a changé, rechargez les réglages.')
 if(used()>=3)fail(409,'Présentation déjà réalisée.')
 const t=token()
 set('ticket',digest(t))
 res.json({url:origin+'/ouverture#'+t})
})
app.post('/api/upload',single(80),async(req,res)=>{
 if(!req.file)fail(400,'Sélectionnez un fichier.')
 res.json(await ingest(req.file.buffer,{video:req.file.mimetype==='video/mp4'}))
})
app.get(['/api/media/:id','/api/media/:id/:variant'],(req,res)=>{
 const m=file(req.params.id),v=req.params.variant||'display'
 if(!m||!['original','export','display','thumb'].includes(v))fail(404,'Média inconnu.')
 const name=m[v]||m.display
 if(v==='original'||v==='export')return res.download(join(mediaDir,name),'Grace-Fashion-'+v+'.'+name.split('.').at(-1))
 res.sendFile(join(mediaDir,name))
})
for(const kind of ['clients','orders','creations']){
 app.post('/api/'+kind,(req,res)=>res.status(201).json(tx(()=>save(kind,req.body))))
 app.put('/api/'+kind+'/:id',(req,res)=>res.json(tx(()=>save(kind,req.body,current(kind,req.params.id,req.body.rev)))))
}
app.post('/api/requests/:id/accept',(req,res)=>{
 res.json(tx(()=>{
  const b=req.body,r=current('requests',req.params.id,b.rev)
  if(r.status!=='new')fail(409,'Cette demande est déjà traitée.')
  const client=b.clientId?record('clients',b.clientId):save('clients',b.client)
  if(!client)fail(404,'Client introuvable.')
  const order=save('orders',{...b.order,clientId:client.id,media:[...r.media,...(b.order?.media||[]).filter(m=>!r.media.some(item=>item.id===m.id))]})
  put('requests',{...r,clientId:client.id,orderId:order.id,status:'accepted'},r)
  return {client,order}
 }))
})
app.post('/api/requests/:id/archive',(req,res)=>{
 const r=current('requests',req.params.id,req.body.rev)
 res.json(put('requests',{...r,status:'archived'},r))
})
app.post('/api/backups',async(req,res)=>{await archive();res.json({ok:true})})
app.get('/api/backups/:name',(req,res)=>{
 if(!list().some(b=>b.name===req.params.name))fail(404,'Sauvegarde introuvable.')
 res.download(join(backups,req.params.name))
})
app.use((req,res)=>res.status(404).send('Page introuvable'))
app.use((err,req,res,next)=>{
 if(res.headersSent)return next(err)
 const uploadError=err instanceof multer.MulterError
 const code=err.codeHTTP||(uploadError?413:err.status||500)
 if(code>=500)console.error('Erreur serveur',err.name,err.code)
 res.status(code).json({error:err.codeHTTP?err.message:uploadError?'Fichier trop lourd ou format inattendu.':code>=500?'Opération impossible. Vérifiez le stockage.':'Requête invalide.'})
})
app.listen(port,'127.0.0.1',()=>{console.log('Grâce Fashion · '+origin);automatic();setInterval(automatic,15*60*1000).unref()})



