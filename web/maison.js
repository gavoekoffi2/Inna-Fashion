import {surprise} from './cadeau.js'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const make=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el}
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), first=$('#accueil')
const mediaURL=(m,what='display')=>'/visuel/'+m.id+'/'+what
const cover=c=>c.media.find(m=>m.id===c.cover)||c.media[0]
const fmt=n=>String(n).padStart(2,'0')
const detail=$('#detail'),form=$('#formDialog'),request=$('#request'),film=$('#film')
function menu(open){
 $('header').classList.toggle('expanded',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu($('#menu').getAttribute('aria-expanded')!=='true')
$('nav').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);$('.screen')?.classList.remove('expanded')}})
function swipe(el,move){
 let x=0,y=0
 el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true})
 el.addEventListener('touchend',e=>{
  if(el.classList.contains('zoom'))return
  const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
  if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy))move(dx<0?1:-1)
 },{passive:true})
}
function runway(items){
 const slides=items.filter(c=>c.featured&&cover(c)?.type==='image')
 if(!slides.length){const c=items.find(c=>cover(c)?.type==='image');if(c)slides.push(c)}
 const frames=slides.map((c,i)=>{
  const photo=cover(c),im=new Image()
  im.alt='';im.fetchPriority=i?'low':'high'
  im.src=mediaURL(photo,photo.hero?'hero':'display')
  im.classList.toggle('full',!photo.hero);$('.hero-images').append(im);return im
 })
 let index=0
 function show(diff){
  index=(index+diff+frames.length)%frames.length
  first.dataset.index=index
  frames.forEach((f,i)=>f.classList.toggle('on',i===index))
  $('#count').replaceChildren(fmt(index+1),make('i'),make('small',fmt(frames.length)))
  $('#count').setAttribute('aria-label',slides[index].title+', '+(index+1)+' sur '+frames.length)
 }
 if(!slides.length)return
 show(0)
 $('#slider').hidden=slides.length<2
 $('#slider .left').onclick=()=>show(-1)
 $('#slider .right').onclick=()=>show(1)
 if(slides.length>1)swipe(first,show)
}
const cats=['Toutes','Femme','Homme','Enfant','Mariage','Dot et cérémonies','Ensembles coordonnés','Robes de soirée','Sacs','Coiffes','Accessoires']
let selection=[],index=0
function showPhoto(c,n){
 const view=$('.viewer'),m=c.media[n],img=m.type==='video'?make('video'):new Image()
 view.classList.remove('zoom')
 img.src=mediaURL(m)
 if(m.type==='video'){img.muted=true;img.playsInline=true;img.controls=true}
 else{img.alt=c.title+' · vue '+(n+1);img.onclick=()=>view.classList.toggle('zoom')}
 view.replaceChildren(img)
 $$('#thumbs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
}
function inspect(n){
 index=(n+selection.length)%selection.length
 const c=selection[index]
 $('.info h2').textContent=c.title
 $('.info .label').textContent=c.category
 $('.description').textContent=c.description
 $('.browse span').textContent=fmt(index+1)+' / '+fmt(selection.length)
 $('.browse').hidden=selection.length<2
 $('#thumbs').replaceChildren()
 if(c.media.length>1)c.media.forEach((m,i)=>{
  const b=make('button')
  b.setAttribute('aria-label','Afficher la vue '+(i+1))
  if(m.type==='video')b.textContent='▷'
  else{const im=new Image();im.src=mediaURL(m,'thumb');im.alt='';b.append(im)}
  b.onclick=()=>showPhoto(c,i);$('#thumbs').append(b)
 })
 showPhoto(c,0)
 if(!detail.open)detail.showModal()
 detail.scrollTop=0
}
detail.onclose=()=>$('.viewer').replaceChildren()
$('.browse .left').onclick=()=>inspect(index-1)
$('.browse .right').onclick=()=>inspect(index+1)
detail.onkeydown=e=>{if(e.key==='ArrowRight')inspect(index+1);if(e.key==='ArrowLeft')inspect(index-1)}
swipe($('.viewer'),d=>inspect(index+d))
for(const dialog of [detail,form]){
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}})
}
function catalogue(items){
 const looks=$('#looks'),more=$('#more')
 function next(){
  const start=looks.children.length
  selection.slice(start,start+6).forEach((c,i)=>{
   const m=cover(c),card=make('button'),photo=make('span'),im=m.type==='image'?new Image():make('video')
   im.loading='lazy';im.alt=''
   if(m.type==='video'){im.playsInline=true;im.muted=true;im.preload='metadata'}
   im.src=mediaURL(m,m.type==='image'?'thumb':'display')
   card.className='look';photo.className='photo'
   const plus=make('b',m.type==='image'?'+':'▷');plus.setAttribute('aria-hidden','true')
   photo.append(im,plus);card.append(photo,make('strong',c.title),make('small',c.category))
   card.onclick=()=>inspect(start+i)
   looks.append(card)
  })
  more.hidden=looks.children.length>=selection.length
 }
 more.onclick=()=>{const start=looks.children.length;next();looks.children[start]?.focus({preventScroll:true})}
 for(const cat of cats){
  const entries=items.filter(c=>cat==='Toutes'||[c.category,...c.tags].includes(cat))
  if(!entries.length)continue
  const b=make('button',cat)
  b.setAttribute('aria-pressed',cat==='Toutes')
  b.onclick=()=>{
   $$('#filters button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)))
   $('#filters').scrollTo({left:b.offsetLeft-$('#filters').offsetLeft-10,behavior:reduce.matches?'instant':'smooth'})
   selection=entries;looks.replaceChildren();next()
  }
  $('#filters').append(b)
 }
 selection=items;next()
 if(!items.length)looks.textContent='La sélection de l’atelier est en préparation.'
}
function studio(c){
 const m=c&&(cover(c)?.type==='image'?cover(c):c.media.find(m=>m.type==='image')),el=$('#studio')
 if(!m){el.hidden=true;return}
 const img=new Image()
 img.alt='La créatrice de Grâce Fashion au travail, son mètre autour du cou, à sa machine à coudre.'
 img.src=mediaURL(m);el.prepend(img)
 if(reduce.matches)return
 el.classList.add('wait')
 const io=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  io.disconnect()
  img.decode().then(()=>el.classList.add('stitched')).catch(()=>{}).finally(()=>el.classList.remove('wait'))
 },{rootMargin:'0px 0px -14% 0px'})
 io.observe(el)
}
function showFilm(c){
 const m=c&&(cover(c)?.type==='video'?cover(c):c.media.find(m=>m.type==='video'))
 if(!m){$$('.filmLink').forEach(a=>a.hidden=true);return}
 $('#defile').hidden=false
 if(m.poster)film.poster=mediaURL(m,'thumb')
 let manualPause=false
 function load(){
  if(!film.hasAttribute('src'))film.src=mediaURL(m,m.mobile&&(innerWidth<=760||navigator.connection?.saveData)?'mobile':'display')
 }
 const update=()=>{
  $('#toggle span:last-child').textContent=film.paused?'Lire le film':'Mettre en pause'
  $('#toggle use').setAttribute('href',film.paused?'#play':'#pause')
 }
 film.onpause=film.onplay=update
 film.muted=true
 const play=()=>{load();film.play().catch(update)}
 $('#toggle').onclick=film.onclick=()=>{manualPause=!film.paused;if(manualPause)film.pause();else play()}
 $('#enlarge').onclick=async()=>{
  load()
  if(document.fullscreenElement)return document.exitFullscreen()
  const screen=$('.screen')
  if(!screen.classList.contains('expanded')){
   if(film.webkitEnterFullscreen&&!screen.requestFullscreen)return film.webkitEnterFullscreen()
   try{await screen.requestFullscreen();return}catch{}
  }
  screen.classList.toggle('expanded')
 }
 new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){if(!manualPause&&!reduce.matches&&!navigator.connection?.saveData)play()}
  else if(!document.fullscreenElement)film.pause()
 },{threshold:.18}).observe(film)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()})
}
function showForm(piece){
 menu(false)
 if(detail.open)detail.close()
 $('#merci').hidden=true;request.hidden=false;$('#error').textContent=''
 request.elements.piece.value=piece?.id||''
 if(piece)request.elements.wish.value=piece.title
 form.showModal();form.scrollTop=0
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href="/demande"]')
 if(a){e.preventDefault();showForm(detail.contains(a)?selection[index]:null)}
})
form.addEventListener('close',()=>{if(location.pathname==='/demande')history.replaceState(null,'','/')})
$('#merci button').onclick=()=>{form.close();location.hash='creations'}
request.onsubmit=async e=>{
 e.preventDefault()
 const button=request.querySelector('button'),error=$('#error')
 button.disabled=true;error.textContent=''
 try{
  const body=new FormData(request)
  if(body.get('file').size>16*1024*1024)throw Error('La photo dépasse 16 Mo.')
  if(!body.get('file').size)body.delete('file')
  const res=await fetch('/api/requests',{method:'POST',body})
  if(!res.ok)throw Error((await res.json()).error)
  request.reset();request.hidden=true;$('#merci').hidden=false;form.scrollTop=0;$('#merci button').focus()
 }catch(err){error.textContent=err.message==='Failed to fetch'?'Connexion interrompue. Réessayez.':err.message}
 finally{button.disabled=false}
}
if(location.pathname==='/ouverture')surprise()
if(location.pathname==='/demande')showForm()
fetch('/api/catalogue').then(r=>r.json()).then(data=>{
 const items=data.filter(c=>c.kind==='piece')
 runway(items);catalogue(items);studio(data.find(c=>c.kind==='portrait'));showFilm(data.find(c=>c.kind==='film'))
 const target=location.hash.slice(1)
 if(['creations','maison','defile'].includes(target))document.getElementById(target).scrollIntoView({behavior:'instant'})
}).catch(()=>{$('#looks').textContent='La galerie est indisponible. Rechargez la page dans un instant.'})
