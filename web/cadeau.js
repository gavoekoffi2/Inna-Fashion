// Aucun passage sur GET, préchargement, visite, lien périmé, retour arrière ou rechargement.
export async function surprise(){
 const token=location.hash.slice(1)
 const gift=document.getElementById('gift')
 const leave=()=>{if(gift.open)gift.close();gift.replaceChildren();history.replaceState(null,'','/');window.scrollTo(0,0)}
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return leave()
 async function post(name,confirm=false){
  const res=await fetch('/api/open/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,confirm})})
  if(!res.ok)throw Error('Indisponible')
  return res.json()
 }
 gift.showModal()
 gift.addEventListener('cancel',e=>{e.preventDefault();leave()})
 const {number}=await post('check').catch(()=>({}))
 if(!number||!gift.open)return leave()
 const flourish='<svg class="curl" viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid slice"><g><path pathLength="1" d="M-50 320C198 86 354 443 301 373S308 91 189 156C33 241 359 355 500 240S728 20 778 142C816 234 654 176 736 99S949 73 1050 114"/><path pathLength="1" d="M-50 345C195 104 349 456 310 371S311 86 190 149C28 236 361 378 500 243S712 36 769 146C830 263 639 186 730 97S942 55 1050 98"/></g></svg>'
 gift.innerHTML='<div class="inside"><div class="year">2027</div><div class="dedication"><span>À tes mains de créatrice</span><strong>Grâce <em>Fashion</em></strong><div class="newyear">Belle année 2027</div></div></div>'+
 '<div class="leaf l"></div><div class="leaf r"></div>'+
 '<div class="parcel">'+flourish+'<div class="ribbon"></div><div class="seal"><img src="/gf.svg" alt="" width="90" height="82"></div><p>Un cadeau pour toi</p><button id="unwrap">Ouvrir mon cadeau <svg><use href="#arrow"/></svg></button><div class="occasion">'+(number===3?'2027':'Essai privé · '+number+' sur 2')+'</div></div>'+
 '<button id="bypass">Passer <svg><use href="#arrow"/></svg></button>'
 const q=s=>gift.querySelector(s)
 q('#bypass').onclick=leave
 gift.onkeydown=e=>{if(e.key==='Enter'&&e.target===gift)q('#unwrap')?.click()}
 const button=q('#unwrap')
 gift.focus({preventScroll:true})
 button.onclick=async()=>{
  if(button.disabled)return
  button.disabled=true
  await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,900))])
  if(!gift.open)return
  const result=await post('reveal',true).catch(()=>null)
  if(!result||!gift.open)return leave()
  history.replaceState(null,'','/')
  gift.classList.add('opening')
  gift.focus({preventScroll:true})
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  if(!reduced){
   for(let i=0;i<56;i++){
    const fleck=document.createElement('i')
    fleck.className='fleck'
    q('.inside').append(fleck)
    const a=2.4*i,r=18+(i*29%60)
    fleck.animate([{transform:'scale(0)',opacity:0},{opacity:1,offset:.24},{transform:'translate('+Math.sin(a)*r+'vmax,'+Math.cos(a)*r+'vmax) scale('+(i%3+1)/2+') rotate(150deg)',opacity:0}],{delay:1000+6*i,duration:1900+(i%9)*148,easing:'cubic-bezier(.15,.55,.35,1)'})
   }
  }
  setTimeout(leave,reduced?2300:5900)
 }
 window.addEventListener('pagehide',leave,{once:true})
}
