// The workshop: clients, measurements, orders, requests, creations. Started from the maison's first version, wired to the online notebook.
import { reduire } from '../js/demande.js'
const $ = (s, root = document) => root.querySelector(s)
const access = $('#access'), shell = $('#shell'), rail = $('#rail'), main = $('#main')
const sheet = $('#sheet'), notice = $('#notice')
let state = null, timer, saving = false
const stages = ['Demande', 'Mesures', 'Tissu', 'Confection', 'Essayage', 'Retouches', 'Livraison', 'Livrée']
const categories = ['Mariage', 'Dot et cérémonies', 'Ensembles coordonnés', 'Robes de soirée', 'Femme', 'Homme', 'Enfant', 'Sacs', 'Coiffes', 'Accessoires']
const sections = {
  'Buste et épaules': ['Tour de cou', 'Carrure devant', 'Carrure dos', 'Épaule', 'Tour de poitrine', 'Dessous de poitrine', 'Hauteur poitrine', 'Écart poitrine', 'Longueur dos', 'Longueur devant'],
  'Taille et bassin': ['Tour de taille', 'Tour de ventre', 'Petites hanches', 'Tour de bassin', 'Hauteur bassin'],
  'Bras et manches': ['Emmanchure', 'Tour de bras', 'Tour de coude', 'Tour de poignet', 'Longueur manche'],
  'Jambes et pantalon': ['Fourche', 'Entrejambe', 'Tour de cuisse', 'Tour de genou', 'Tour de mollet', 'Tour de cheville', 'Longueur pantalon'],
  'Longueurs et accessoires': ['Stature', 'Longueur haut', 'Longueur robe', 'Longueur jupe', 'Longueur veste', 'Tour de tête']
}
const nav = [
  ['accueil', 'home', 'Accueil'], ['demandes', 'inbox', 'Demandes'], ['clients', 'people', 'Clients'],
  ['commandes', 'scissors', 'Commandes'], ['creations', 'hanger', 'Créations']
]
const icons = {
  trash:'M4 6H20M9 6V3H15V6M6 6 7 21H17L18 6M10 10V17M14 10V17',
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  inbox:'M3 13 6 4H18L21 13V20H3ZM3 13H8L10 16H14L16 13H21',
  people:'M2 21V19Q2 14 9 14T16 19V21M13 7A4 4 0 1 1 5 7A4 4 0 1 1 13 7M17 4C21 5 21 10 17 11M19 15Q22 16 22 20',
  scissors:'M21 4 8 16M8 8 21 20M9 6A3 3 0 1 1 3 6A3 3 0 1 1 9 6M9 18A3 3 0 1 1 3 18A3 3 0 1 1 9 18',
  hanger:'M9 7A3 3 0 1 1 12 10V12L2.5 18Q1 20 4 20H20Q23 20 21.5 18L12 12',
  settings:'M3 7H8M12 7H21M3 17H12M16 17H21M8 4H12V10H8ZM12 14H16V20H12Z',
  exit:'M10 4H4V20H10M8 12H21M16 7L21 12L16 17',
  plus:'M5 12H19M12 5V19',
  close:'M5 5 19 19M19 5 5 19',
  back:'M20 12H4M10 6 4 12 10 18',
  link:'M10 7 12 5A5 5 0 0 1 19 12L17 14M14 17 12 19A5 5 0 0 1 5 12L7 10M8 16 16 8',
  next:'M9 6 15 12 9 18', open:'M14 4H20V10M20 4 10 14M9 5H4V20H19V15',
  check:'M4 13 10 19 21 6', calendar:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15H11',
  edit:'M4 16 17 3 21 7 8 20 3 21ZM14 6 18 10', camera:'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15 21 21',
  share:'M8 12A3 3 0 1 1 2 12A3 3 0 1 1 8 12M22 5A3 3 0 1 1 16 5A3 3 0 1 1 22 5M22 19A3 3 0 1 1 16 19A3 3 0 1 1 22 19M8 11 16 6M8 13 16 18',
  copy:'M8 8H20V21H8ZM4 16V3H15',
  money:'M3 5H21V19H3ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M6 12H6.1M18 12H18.1',
  ruler:'M2 16 16 2 22 8 8 22ZM6 12 9 15M10 8 12 10M14 4 17 7',
  chat:'M6 19 2 21 3.5 15A9.5 9.5 0 1 1 6 19ZM7 11H17M7 15H13',
  download:'M4 16V21H20V16M12 3V15M7 10 12 15 17 10',
  lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
  gift:'M4 10H20V21H4ZM2 6H22V10H2ZM12 6V21M12 6C7 -3 1 6 8 6M12 6C17 -3 23 6 16 6',
  refresh:'M20 10A8.5 8.5 0 1 0 19 17M20 4V10H14',
  bell:'M4 17H20L18 14V10A6 6 0 0 0 6 10V14ZM10 21H14M12 2V4'
}
const icon = name => name ? `<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="${icons[name]}"/></svg>` : ''
const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const enc = encodeURIComponent
const norm = x => String(x || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[\s.()+-]/g, '').toLowerCase()
const byId = (list,id) => list.find(x => x.id === id)
const clientFor = order => byId(state.clients, order.clientId) || {}
const clientName = order => clientFor(order).name || 'Client introuvable'
const pad = n => String(n).padStart(2, '0')
const day = (date = new Date()) => [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')
const asDate = value => new Date(value?.length === 10 ? value + 'T12:00' : value)
function date(value, time = false) {
  if (!value || isNaN(asDate(value))) return ''
  return asDate(value).toLocaleString('fr-FR', {day:'numeric', month:'short', year:'numeric', ...(time ? {hour:'2-digit', minute:'2-digit'} : {})})
}
const currentDate = () => new Date().toLocaleDateString('fr-FR',{weekday:'long', day:'numeric', month:'long', year:'numeric'})
const money = (order, amount) => Number(amount || 0).toLocaleString('fr-FR',{maximumFractionDigits:2}) + ' ' + (order.currency || 'FCFA')
const paid = order => (order.payments || []).reduce((sum,p) => sum + Number(p.amount), 0)
const balance = order => Math.round(((order.total || 0) - paid(order)) * 100) / 100
const finished = order => order.stage === stages.at(-1)
const upcoming = orders => orders.filter(o => !finished(o)).sort((a,b) => (a.due || 'z').localeCompare(b.due || 'z'))
const recent = list => [...list].sort((a,b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))
const linkTo = (route,id) => '#' + route + (id ? '/' + enc(id) : '')
const pill = (text,color='') => `<span class="pill ${color}">${e(text)}</span>`
const avatar = name => `<span class="avatar" aria-hidden="true">${e((name || '?').trim().split(/\s+/).slice(0,2).map(s => s.charAt(0)).join('').toUpperCase())}</span>`
const button = (action, label, symbol='', data='', cls='btn') => `<button type="button" class="${cls}" data-action="${action}" data-id="${e(data)}">${icon(symbol)}${e(label)}</button>`
const link = (href,label,symbol='',cls='txt') => `<a href="${e(href)}" class="${cls}">${icon(symbol)}${e(label)}</a>`
const back = (href,text) => link(href,text,'back','txt back')
const title = (heading,actions='',eyebrow='',sub='') => `<div class="spread page-head"><div>${eyebrow ? `<div class="eyebrow">${e(eyebrow)}</div>` : ''}<h1>${e(heading)}</h1>${sub ? `<p class="muted">${e(sub)}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`
const panel = (heading,body,action='') => `<section class="paper"><div class="spread paper-head"><h2>${e(heading)}</h2>${action}</div><div class="items">${body}</div></section>`
const box = (heading,body,action='') => `<section class="paper pad stack"><div class="spread"><h2>${e(heading)}</h2>${action}</div>${body}</section>`
const empty = (symbol, heading, hint='', actions='') => `<div class="empty">${icon(symbol)}<strong>${e(heading)}</strong><p class="small">${e(hint)}</p>${actions}</div>`
const listItem = (url, prefix, heading, description, tags='') => `<a class="item" href="${e(url)}">${prefix}<span class="grow"><span class="title">${e(heading)}</span>${description ? `<small>${e(description)}</small>` : ''}${tags}</span>${icon('next')}</a>`
const rows = items => `<dl>${Object.entries(items).filter(([,v]) => v || v===0).map(([k,v])=>`<div${String(v).length>23 || String(v).includes('@') ? ' class="full"' : ''}><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`
const mediaUrl = (m, suffix='') => m.coupe && suffix==='/export' ? m.src+'-export' : m.src ? (suffix === '/thumb' ? m.thumb : m.src) : `/api/media/${enc(m.id)}${suffix}`
const mediaFigure = (m,label='Photo') => m.type === 'video' ? `<video src="${mediaUrl(m)}" controls preload="metadata" playsinline></video>` : `<img src="${mediaUrl(m)}" alt="${e(label)}" loading="lazy">`
function previews(media=[], allowExport=false) {
  return `<div class="preview">${media.map((m,i) => `<figure>
    ${m.type==='video' ? mediaFigure(m) : `<a href="${mediaUrl(m)}" target="_blank" rel="noopener noreferrer" aria-label="Agrandir la photo ${i+1}">${mediaFigure(m,'Photo '+(i+1))}</a>`}
    ${allowExport ? `<a class="btn" href="${mediaUrl(m,'/export')}" download>${icon('download')}Télécharger</a>${m.studio==='attente'?'<small role="status">Fond studio en préparation…</small>':m.studio==='oui'?button('studio',m.original?'Mettre le fond studio':'Reprendre la photo d’origine','camera',m.id+':'+(m.original?0:1),'txt'):m.studio==='non'?'<small>Photo gardée telle quelle</small>':''}` : ''}
    ${allowExport ? '' : `<a class="txt" href="${mediaUrl(m,'/export')}" download>${icon('download')}Télécharger</a>`}</figure>`).join('')}</div>`
}

function notify(text,fail=false) {
  clearTimeout(timer)
  notice.classList.toggle('fail',fail)
  notice.textContent = text
  timer = setTimeout(()=> {notice.textContent=''}, fail ? 7000 : 2300)
}
async function api(url, data, method = data === undefined ? 'GET' : 'POST') {
  const headers = {}
  let body
  if (data !== undefined) {
    if (state?.csrf) headers['X-CSRF'] = state.csrf
    if (data instanceof FormData) body = data
    else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(data)
    }
  }
  let response
  try {
    response = await fetch('/api/'+url, {method,headers,body,cache:'no-store',credentials:'same-origin'})
  } catch {
    throw new Error('Connexion impossible. Vérifiez le réseau et réessayez.')
  }
  const value = await response.json().catch(()=>({}))
  if (!response.ok) {
    const err = new Error(value.error || 'Cette opération a échoué. Réessayez.')
    err.status = response.status
    if (response.status === 401 && !(['login','password','gift','ia'].includes(url) || url.endsWith('/restore'))) {
      lock(state ? 'Votre session a expiré. Reconnectez-vous.' : '')
    }
    throw err
  }
  return value
}
async function refresh(route, message) {
  const data = await api('atelier')
  state = data
  access.replaceChildren()
  access.hidden = true
  shell.hidden = false
  if (sheet.open) sheet.close()
  if (route && location.hash !== route) location.hash = route
  else render(!route)
  if (message) notify(message)
}
function lock(message='') {
  state = null
  filterState = null
  if (sheet.open) sheet.close()
  sheet.replaceChildren()
  main.replaceChildren()
  rail.replaceChildren()
  shell.hidden = true
  access.hidden = false
  notice.textContent = ''
  access.innerHTML = `<main class="auth">
    <img src="/marque.svg" width="72" height="72" alt="Grâce Fashion">
    <h1>L’atelier</h1><p class="muted">Espace privé de Grâce Fashion</p>
    <form class="stack" id="login" method="post">
      <input type="hidden" name="username" value="atelier" autocomplete="username">
      <label>Mot de passe<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="error" role="alert">${e(message)}</p>
      <button class="btn primary" type="submit">${icon('lock')}Se connecter</button>
    </form>
    <a class="txt" href="/">${icon('back')}Retour à la maison</a>
  </main>`
  $('#login').onsubmit = async ev => {
    ev.preventDefault()
    const form = ev.currentTarget
    $('button',form).disabled = true
    try {
      const saisi = form.elements.password.value
      await api('login',{password:saisi})
      form.reset()
      if (!location.hash) history.replaceState(null,'','#accueil') // no hashchange event: it would close the window opened below
      await refresh(location.hash)
      if (state.premier) premierMotDePasse(saisi)
    } catch (err) {
      $('.error',form).textContent = err.message
      $('button',form).disabled = false
    }
  }
}
function navigation(section) {
  const n = state.requests.filter(r => r.status === 'new').length
  const current = name => section === name ? 'aria-current="page"' : ''
  rail.innerHTML = `<a class="brand" href="#accueil"><img src="/marque.svg" alt="" width="42" height="42"><div><strong>Grâce Fashion</strong><span>Atelier privé</span></div></a>
    <nav aria-label="Atelier">${nav.map(([key,symbol,label]) => `<a href="#${key}" ${current(key)}>${icon(symbol)}${label}${key==='demandes' && n ? `<span class="count">${n}</span>` : ''}</a>`).join('')}</nav>
    <div class="rail-end">
      <button type="button" data-action="refresh" aria-label="Actualiser">${icon('refresh')}<span>Actualiser</span></button>
      <a href="/" target="_blank" rel="noopener noreferrer" class="desktop-only">${icon('open')}Voir le site</a>
      <a href="#reglages" ${current('reglages')} aria-label="Réglages">${icon('settings')}<span>Réglages</span></a>
      <button type="button" data-action="logout" aria-label="Déconnexion">${icon('exit')}<span>Déconnexion</span></button>
    </div>`
}
// While the studio prepares a photo, look again every few seconds so it appears by itself.
let veille = 0
function surveiller() {
  clearTimeout(veille)
  if (!state?.creations.some(c=>c.media.some(m=>m.studio==='attente'))) return
  veille = setTimeout(async()=>{
    if (!state || sheet.open || saving || document.hidden || !location.hash.startsWith('#creations/')) return surveiller()
    try { state = await api('atelier'); if (!sheet.open && !saving) render(true) } catch { surveiller() }
  },6000)
}
function render(stay = false) {
  if (!state) return
  surveiller()
  filterState = null
  const [section,id] = location.hash.slice(1).split('/')
  const current = Object.hasOwn(pages,section) ? section : 'accueil'
  navigation(current)
  main.innerHTML = '<div class="page"></div>'
  const page = $('.page')
  const item = id ? byId(state[{clients:'clients',commandes:'orders',creations:'creations',demandes:'requests'}[current]] || [],id) : null
  page.innerHTML = pages[current](item)
  applyFilters()
  if (!stay) {
    window.scrollTo(0,0)
    main.focus({preventScroll:true})
  }
}

const requestStatus = {new:'À traiter', accepted:'Validée', archived:'Archivée'}
const requestBadge = r => pill(requestStatus[r.status], {new:'amber',accepted:'sage',archived:''}[r.status])
const requestRow = r => listItem(linkTo('demandes',r.id),avatar(r.name),r.name,[r.wish || r.occasion, date(r.createdAt)].filter(Boolean).join(' · '),requestBadge(r))
const late = o => !finished(o) && o.due && o.due <= day()
const orderRow = o => listItem(linkTo('commandes',o.id),avatar(clientName(o)),o.title,[clientName(o),o.due && 'Pour le '+ date(o.due)].filter(Boolean).join(' · '),pill(o.stage,finished(o)?'sage':'rose')+(late(o)?' '+pill(o.due===day()?'Aujourd’hui':'En retard','amber'):''))
function agenda(all=false) {
  const events = []
  for (const o of state.orders) {
    for (const a of o.appointments || []) if (!a.done) events.push({o,when:a.date,heading:a.title || 'Rendez-vous',appointment:true})
    if (o.due && !finished(o)) events.push({o,when:o.due,heading:'Livraison prévue'})
  }
  events.sort((a,b) => a.when.localeCompare(b.when))
  const lines = events.slice(0, all ? events.length : 5).map(({o,when,heading,appointment}) => {
    const d = asDate(when)
    const overdue = when.slice(0,10)<day()
    const today = when.slice(0,10)===day()
    const info = appointment ? when.slice(11,16).replace(':',' h ') : ''
    return listItem(linkTo('commandes',o.id),
      `<span class="stamp">${d.getDate()}<span>${e(d.toLocaleDateString('fr-FR',{month:'short'}))}</span></span>`,
      [heading,info].filter(Boolean).join(' · '),
      [clientName(o),o.title].join(' · '),overdue ? pill('À revoir','amber') : today ? pill('Aujourd’hui','sage') : '')
  }).join('')
  return panel(all ? 'Rendez-vous et livraisons' : 'Agenda', lines || empty('calendar','Votre agenda est libre','Les rendez-vous et les dates de livraison apparaîtront ici.'),
    all ? '' : link('#agenda','Tout voir','calendar'))
}
function home() {
  const inbox = recent(state.requests.filter(r => r.status === 'new'))
  const active = upcoming(state.orders)
  const metric = (href,symbol,total,text) => `<a href="${href}" class="paper metric">${icon(symbol)}<b>${total}</b><span>${text}</span></a>`
  const embroidery = `<svg viewBox="0 0 310 215" fill="none" stroke="currentColor" class="embroidery" aria-hidden="true">
    <g stroke-width="1.2"><path d="M-5 225Q158 176 115 56C82 -32 10 54 68 96C126 139 212 63 235 -4M22 229C171 189 177 45 97 25C55 14 43 90 91 107S204 101 251 -3" stroke-dasharray="4 5"/>
    <path d="M40 232C117 206 205 149 206 46C206 6 153 10 170 65C185 114 251 158 250 227M61 235C148 192 221 135 218 46C217 -12 139 4 159 72C177 131 231 153 236 226"/>
    <path d="M91 233C178 200 303 38 283 -7M113 234C218 186 291 74 298 -5M138 234C243 178 322 62 321 -5" stroke-dasharray="3 5"/>
    <path d="M198 218Q249 141 320 162M184 222Q249 116 320 147M227 220Q258 169 321 177M254 219Q278 185 318 194"/></g>
  </svg>`
  return title('Mon atelier', button('form-link','Lien de demande','link'),currentDate()) +
    `<section class="hero stack tight">${embroidery}<span class="eyebrow">${icon('scissors')}Sur mesure</span>
      <h2>Une nouvelle pièce ?</h2><p>Ouvrez une commande ou ajoutez une fiche au carnet.</p>
      <div class="actions">${button('order-edit','Créer une commande','plus')}${button('client-edit','Ajouter un client','people','','txt')}</div>
    </section>
    <div class="metrics">
      ${metric('#demandes','inbox',inbox.length,'À traiter')}${metric('#commandes','scissors',active.length,'En cours')}${metric('#clients','people',state.clients.length,'Clients')}
    </div>
    <div class="cols">${agenda()}<div class="stack">
      ${inbox.length ? panel('Demandes',inbox.slice(0,3).map(requestRow).join(''),link('#demandes','Tout voir','next')) : ''}
      ${panel('En confection',active.slice(0,4).map(orderRow).join('') || empty('hanger','Aucune commande en cours','Les prochaines pièces à livrer apparaîtront ici.'),link('#commandes','Tout voir','next'))}
    </div></div>`
}

let filterState = null
function listing(items, searchHint, filters, draw, emptyState, gallery = false, defaultFilter = 0) {
  filterState = {items,filters,draw,emptyState,filter:defaultFilter}
  return `<div class="stack">
    <label class="search">${icon('search')}<input type="search" id="search" autocomplete="off" aria-label="${e(searchHint)}" placeholder="${e(searchHint)}"></label>
    ${filters.length ? `<div class="filters">${filters.map(([label],index)=>`<button type="button" class="filter" data-filter="${index}" aria-pressed="${index===defaultFilter}">${e(label)}</button>`).join('')}</div>` : ''}
    <div class="${gallery?'gallery':'paper items'}" id="results"></div>
    <div id="nothing" hidden class="paper"></div>
  </div>`
}
function applyFilters() {
  const input = $('#search')
  if (!input || !filterState) return
  const {items,filters,draw,filter,emptyState} = filterState
  const match = filters[filter]?.[1]
  const term = norm(input.value)
  const visible = items.filter(([x,text]) => (!match || match(x)) && (!term || norm(text).includes(term)))
  $('#results').innerHTML = visible.map(([item])=>draw(item)).join('')
  $('#results').hidden = !visible.length
  $('#nothing').hidden = !!visible.length
  $('#nothing').innerHTML = term ? empty('search','Aucun résultat','Essayez un autre mot ou changez de filtre.') : emptyState
}
function requests(r) {
  if (!r) return title('Demandes',button('form-link','Partager le formulaire','link','','btn primary'),'Sur mesure') +
    listing(recent(state.requests).map(x=>[x,[x.name,x.phone,x.wish,x.occasion].join(' ')]),'Nom, numéro ou tenue',
      [['À traiter',x=>x.status==='new'],['Validées',x=>x.status==='accepted'],['Archivées',x=>x.status==='archived'],['Toutes']],
      requestRow,empty('inbox','Aucune demande ici','Les demandes du formulaire arrivent directement dans cet espace.'))
  const accepted = r.status === 'accepted'
  return back('#demandes','Demandes') + title(r.name,requestBadge(r),'Demande du '+date(r.createdAt)) +
    `<div class="cols"><div class="stack">
    ${box('La pièce',rows({'Tenue souhaitée':r.wish,Occasion:r.occasion,Date:date(r.date),Couleurs:r.colors,Tissu:r.fabric,Budget:r.budget,'Mesures indiquées':r.measurements,Notes:r.notes})+previews(r.media))}
    </div><div class="stack">
    ${box('Contact',rows({Téléphone:r.phone,Courriel:r.email,Disponibilités:r.availability})+contactButtons(r,'request'))}
    ${accepted ? box('Demande validée',`<div class="actions">${link(linkTo('clients',r.clientId),'Fiche client','people','btn')}${link(linkTo('commandes',r.orderId),'Commande','scissors','btn primary')}</div>`) :
      r.status==='archived' ? '<p class="hint">Cette demande est archivée.</p>' : box('Suite à donner',`<p class="muted small">Vérifiez les coordonnées, le modèle et la date avant de créer la commande.</p>
      ${button('accept','Valider la demande','check',r.id,'btn primary')}${r.status==='new'?button('archive','Archiver sans suite','',r.id,'txt'):''}`)}
    </div></div>`
}

function contactButtons(x,context,id=x.id) {
  return `<div class="actions">
    ${x.phone ? `${button('chat-'+context,'WhatsApp','chat',id)}<a class="btn" href="tel:${e(x.phone.replace(/[^\d+]/g,''))}">Appeler</a>`:''}
    ${x.email ? `<a class="btn" href="mailto:${e(enc(x.email).replace('%40','@'))}">Courriel</a>`:''}
  </div>`
}
function measureHistory(c) {
  const history = [...(c.measurements || [])].reverse().sort((a,b) => b.date.localeCompare(a.date))
  return box('Mesures',history.length ? '<div>'+history.map((m,i) =>
    `<details ${i?'':'open'}><summary>${e(date(m.date))} · cm</summary>
      ${rows(Object.fromEntries(Object.entries(m.values || {}).map(([k,v])=>[k,String(v).replace('.',',')])))}${m.notes?`<p class="pre muted">${e(m.notes)}</p>`:''}
    </details>`).join('')+'</div>' : '<p class="muted">Aucune mesure enregistrée.</p>',button('measures','Ajouter','ruler',c.id,'txt'))
}
function clients(c) {
  if (!c) return title('Clients',button('client-edit','Ajouter un client','plus','','btn primary'),'Carnet') +
    listing([...state.clients].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(x=>[x,[x.name,x.phone,x.email].join(' ')]),
      'Nom ou numéro de téléphone',[],x=>listItem(linkTo('clients',x.id),avatar(x.name),x.name,x.phone || x.email),
      empty('people','Votre carnet est vide','Ajoutez un client ou validez une demande pour commencer.'))
  const orders = recent(state.orders.filter(o=>o.clientId===c.id))
  return back('#clients','Carnet') + title(c.name,button('client-edit','Modifier','edit',c.id),'Fiche client')+
    `<div class="cols"><div class="stack">
      ${Object.values(state.ia).some(f=>f.source) ? box('Avant le rendez-vous',`<div id="resume" class="stack resume"><p class="muted small">Un résumé des mesures, commandes et préférences. Le nom et le numéro ne sont pas envoyés.</p></div>${button('resume','Préparer le résumé','edit',c.id)}`) : ''}
      ${box('Coordonnées', rows({Téléphone:c.phone,Courriel:c.email,Adresse:c.address,Notes:c.notes}) + contactButtons(c,'client'))}
      ${panel('Commandes',orders.map(orderRow).join('') || empty('hanger','Aucune commande'),button('order-client','Créer','plus',c.id,'txt'))}
      ${box('Modèles et photos',`<p class="pre">${e(c.models || 'Aucun modèle renseigné.')}</p>`+previews(c.media),button('client-edit','Compléter','camera',c.id,'txt'))}
    </div>${measureHistory(c)}</div>`
}
function exportReminder(order,index) {
  const item = order.appointments[index]
  const start = asDate(item.date)
  if (isNaN(start)) throw new Error('Choisissez une date pour ce rendez-vous.')
  // L’agenda externe n’a besoin d’aucune coordonnée ni mesure.
  const utc = d => d.toISOString().replace(/[-:]|\.\d{3}/g,'')
  const event = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grace Fashion//Atelier//FR','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+order.id+'-'+index+'@grace-fashion.local','SEQUENCE:'+order.rev,
    'DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(start),'DTEND:'+utc(new Date(+start+3600000)),
    'SUMMARY:Grâce Fashion · Rendez-vous','CLASS:PRIVATE',
    ...['-P1D','-PT1H'].flatMap(delay=>['BEGIN:VALARM','TRIGGER:'+delay,'ACTION:DISPLAY','DESCRIPTION:Rendez-vous chez Grâce Fashion','END:VALARM']),
    'END:VEVENT','END:VCALENDAR',''
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([event],{type:'text/calendar;charset=utf-8'}))
  a.download = 'Grace-Fashion-'+day(start)+'.ics'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  notify('Ouvrez le fichier dans votre calendrier pour ajouter le rappel.')
}

function appointmentRow(o,a,index) {
  return `<div class="item"><div class="grow"><p class="title">${e(a.title)}</p><small>${e(date(a.date,true))}</small>
    ${a.done ? pill('Terminé','sage') : a.date.slice(0,10)<=day()?pill(a.date.slice(0,10)===day()?'Aujourd’hui':'À revoir','amber'):''}
    <div class="actions">${button('appointment-edit','Modifier','edit',o.id+':'+index,'txt')}${button('appointment-done',a.done?'Rouvrir':'Terminer','check',o.id+':'+index,'txt')}
      ${a.done?'':button('reminder','Rappel calendrier','bell',o.id+':'+index,'txt')}</div>
  </div></div>`
}
function orderBudget(o) {
  const b = balance(o)
  return box('Règlements',rows({'Prix convenu':o.total?money(o,o.total):'À préciser',Versé:money(o,paid(o)),[b<0?'Excédent':'Solde']:o.total?money(o,Math.abs(b)):'À préciser'})+
    [...(o.payments||[])].reverse().map(p=>`<div class="spread rule"><div><strong>${e(money(o,p.amount))}</strong><p class="muted small">${e(p.note)}</p></div><small>${e(date(p.date))}</small></div>`).join(''),button('payment','Versement','plus',o.id,'txt'))
}
function orders(o) {
  if (!o) return title('Commandes',button('order-edit','Créer une commande','plus','','btn primary'),'Suivi')+
    listing([...upcoming(state.orders),...recent(state.orders.filter(finished))].map(x=>[x,[x.title,clientName(x),clientFor(x).phone,x.stage].join(' ')]),
      'Client, numéro, tenue ou étape',
      [['En cours',x=>!finished(x)],['À livrer',late],['Soldes dus',x=>balance(x)>0],['Livrées',finished],['Toutes']],
      orderRow,empty('scissors','Aucune commande ici','Les commandes seront classées par date de livraison.'))
  const client = clientFor(o)
  const step = Math.max(0,stages.indexOf(o.stage))
  const progress = `<ol class="progress">${stages.map((s,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'done':''}"><i>${i<step?icon('check'):i+1}</i>${s}</li>`).join('')}</ol>`
  const appointments = (o.appointments || []).map((a,i)=>({a,i})).sort((x,y)=>Number(x.a.done)-Number(y.a.done)||x.a.date.localeCompare(y.a.date))
  return back('#commandes','Commandes') + title(o.title,button('order-edit','Modifier','edit',o.id),'Commande')+
    `<div class="cols"><div class="stack">
    ${box('Suivi',`<div>${link(linkTo('clients',o.clientId),clientName(o),'people')}</div>
      ${rows({'Livraison prévue':date(o.due) || 'À fixer','Étape':o.stage})}
      ${progress}${finished(o)?pill('Livrée','sage'):button('progress','Passer à l’étape suivante','check',o.id,'btn primary')}
      ${contactButtons(client,'order',o.id)}`)}
    ${box('Modèle et notes',`<p class="pre">${e(o.notes || 'Aucune note.')}</p>`+previews(o.media))}
    </div><div class="stack">
    ${panel('Rendez-vous',appointments.map(({a,i})=>appointmentRow(o,a,i)).join('') || empty('calendar','Aucun rendez-vous prévu'),button('appointment','Ajouter','plus',o.id,'txt'))}
    ${orderBudget(o)}
    ${box('Fiche client',`<p class="pre">${e(client.name)} · ${e(client.phone)}</p><div class="actions">
      ${link(linkTo('clients',o.clientId),'Voir les mesures','ruler','btn')}${button('measures','Nouvelle prise','plus',o.clientId,'txt')}</div>`)}
    </div></div>`
}

const coverOf = c => byId(c.media,c.cover) || c.media[0]
const creationStatus = c => c.published?pill('Publiée','sage'):c.category==='À vérifier'?pill('À vérifier','amber'):pill('Masquée')
// The same choice as the site: the three newest that are published, ticked, and have a photo.
const en3D = c => state.creations.filter(x=>!x.statique && x.published && x.visite!==false && x.media.some(m=>m.type==='image')).slice(0,3).some(x=>x.id===c.id)
function creationCard(c) {
  const m = coverOf(c)
  return `<a class="creation paper" href="${linkTo('creations',c.id)}">
    <figure>${m?.type==='image'?`<img src="${mediaUrl(m,'/thumb')}" alt="" loading="lazy">`:
      `<div class="fallback">${icon(m?'camera':'hanger')}${m?'Vidéo':'Sans visuel'}</div>`}
    ${creationStatus(c)}</figure><span class="caption"><strong class="title">${e(c.title)}</strong><small>${e(c.category)}${en3D(c)?' · Visite 3D':''}</small></span></a>`
}
function creations(c) {
  if (!c) return title('Créations',button('creation-edit','Ajouter','plus','','btn primary'),'Collection') +
    listing(recent(state.creations).map(x=>[x,[x.title,x.category,...x.tags||[]].join(' ')]),'Nom, catégorie ou mot-clé',
      [['Toutes'],['Publiées',x=>x.published],['Masquées',x=>!x.published],['À vérifier',x=>x.category==='À vérifier'],['Visite 3D',en3D]],
      creationCard,empty('hanger','Aucune création ici','Ajoutez une pièce avec ses photos ou ses vidéos.'),true)
  const cover = coverOf(c)
  return back('#creations','Collection') + title(c.title, button('creation-edit','Modifier','edit',c.id),c.category) +
    `<div class="cols"><div class="stack">
      ${box('Dans la maison',`<div class="actions">${creationStatus(c)}${en3D(c)?pill('Visite 3D','rose'):''}${(c.tags || []).map(x=>pill(x)).join('')}</div>
        <p class="pre">${e(c.description)}</p>
        ${c.category==='À vérifier'?'<p class="hint">Confirmez l’origine et les autorisations de ce visuel, puis choisissez sa catégorie avant toute publication.</p>':''}
        <div class="actions">${c.published?button('toggle','Masquer sur le site','lock',c.id):
          (c.category==='À vérifier' || !cover ? button('creation-edit','Compléter la fiche','edit',c.id):button('toggle','Publier sur le site','open',c.id,'btn primary'))}
        ${button('creation-delete','Supprimer','trash',c.id,'txt')}
        </div>`)}
      ${box('Photos et vidéos',`<p class="muted small">Téléchargez une copie prête à envoyer sur WhatsApp.</p>${previews(c.media,true)}`)}
    </div>
    ${box('Couverture',cover?`<div class="cover">${mediaFigure(cover,c.title)}</div>` : '<p class="muted">À choisir en modifiant la fiche.</p>',button('creation-edit','Choisir','camera',c.id,'txt'))}
    </div>`
}
const giftStep = n => ['Premier essai','Deuxième essai','Présentation finale','Présentation terminée'][n] || 'Terminé'
function settings() {
  const n = state.gift.used
  const backups = state.backups || []
  return title('Réglages',`<a class="btn" href="/" target="_blank" rel="noopener noreferrer">${icon('open')}Voir le site</a>`,'Atelier privé')+
    `<div class="cols"><div class="stack">
      ${box('Accès privé',`<div class="actions">${button('password','Changer le mot de passe','lock')}${button('logout','Se déconnecter','exit','','txt')}</div>`)}
      ${box('Le cadeau 2027',`<div class="spread"><strong>${giftStep(n)}</strong>${pill(n+' / 3','rose')}</div>
        <p class="muted">Deux essais pour vous, puis une unique présentation à la destinataire. Chaque passage est compté sur le serveur, quel que soit l’appareil.</p>
        ${n<3 ? `<p class="small">Seule l’ouverture volontaire de l’écrin consomme un passage. Chaque nouveau lien remplace le précédent.</p>
        ${button('gift','Préparer le lien privé','gift','','btn primary')}` : '<p class="hint">Les entrées se font désormais directement sur le site.</p>'}
        ${button('refresh','Actualiser le compteur','refresh','','txt')}`)}
      ${box('Contact WhatsApp',`<p>${state.whatsapp?`Les visiteurs écrivent au <strong>+${e(state.whatsapp)}</strong>.`:'Les visiteurs écrivent au numéro prévu à la création du site.'}</p>${button('contact','Changer le numéro','chat')}`)}
      ${box('Intelligence artificielle',`<p class="muted">Elle conseille les visiteurs dans le formulaire et prépare vos rendez-vous. Si le premier service tombe, le second prend le relais.</p>
        ${Object.values(state.ia).map((f,i)=>`<div class="spread rule"><strong>${i+1}. ${e(f.nom)}</strong>${f.source?pill('Branché','sage'):pill('Sans clé','amber')}</div>`).join('')}
        ${button('ia','Gérer les clés','lock','','btn primary')}`)}
      ${box('Demandes',`<p class="muted">Le lien du formulaire reste le même pour toutes les demandes.</p>${button('form-link','Afficher le lien','link')}`)}
    </div><div class="stack">
      ${box('Sauvegardes',`<p>Le carnet est copié chaque jour, automatiquement. Les trente dernières copies sont gardées en ligne.</p>
        <p class="hint">Une copie contient les fiches, les mesures et les commandes. Les photos restent dans l’atelier en ligne. Gardez les fichiers téléchargés en lieu sûr.</p>
        ${button('backup','Sauvegarder maintenant','download','','btn primary')}`)}
      ${panel('Archives',backups.map(b=>`<div class="item"><a class="grow" href="/api/backups/${enc(b.name)}" download>
        <span class="title">${e(date(b.name.slice(0,24).replace(/T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z/,'T$1:$2:$3.$4Z'),true))}</span><small>Télécharger la copie</small></a>${button('restore','Revenir à cette copie','refresh',b.name,'txt')}</div>`).join('') || empty('download','Aucune archive disponible'))}
    </div></div>`
}
const pages = {accueil:home, demandes:requests, commandes:orders, clients, creations, reglages:settings,
  agenda:()=>back('#accueil','Accueil')+title('Agenda',button('refresh','Actualiser','refresh'),currentDate(),'Les rappels s’affichent ici. Aucun message n’est envoyé automatiquement.')+agenda(true)}

const input = (name,label,value='',type='text',extra='') => `<label>${e(label)}<input name="${name}" type="${type}" value="${e(value)}" ${extra}></label>`
const area = (name,label,value='',extra='') => `<label>${e(label)}<textarea name="${name}" rows="3" ${extra}>${e(value)}</textarea></label>`
const check = (name,label,checked=false,value='1') => `<label class="check"><input type="checkbox" name="${name}" value="${e(value)}" ${checked?'checked':''}>${e(label)}</label>`
function select(name,label,options,selected='',extra='') {
  return `<label>${e(label)}<select name="${name}" ${extra}>${options.map(x=>{
    const [value,text] = Array.isArray(x)? x : [x,x]
    return `<option value="${e(value)}"${value===selected?' selected':''}>${e(text)}</option>`
  }).join('')}</select></label>`
}
const get = (data, name) => String(data.get(name) || '').trim()
const fields = (data, ...names) => Object.fromEntries(names.map(k=>[k,get(data,k)]))
function modal(heading,body,action='',onSave=null) {
  if (sheet.open) sheet.close()
  sheet.innerHTML = `<form method="post" autocomplete="off">
    <div class="modal-head spread"><h2 id="modal-title">${e(heading)}</h2><button class="icon" type="button" aria-label="Fermer" data-action="close">${icon('close')}</button></div>
    <div class="modal-body stack">${body}<p class="error" role="alert"></p></div>
    ${action?`<div class="modal-actions actions"><button class="btn primary" type="submit">${e(action)}</button></div>`:''}</form>`
  const form = $('form',sheet)
  form.onsubmit = async ev => {
    ev.preventDefault()
    if (!onSave || saving) return
    const submit = $('button[type=submit]',form)
    const error = $('.error',form)
    error.textContent = ''
    saving = true
    try {
      const data = new FormData(form)
      for (const element of form.elements) { element.dataset.prevDisabled = element.disabled ? '1' : ''; element.disabled = true }
      submit.textContent = 'Enregistrement…'
      await onSave(data)
    } catch (err) {
      error.textContent = err.message
      error.scrollIntoView({block:'nearest'})
    } finally {
      saving = false
      for (const element of form.elements) element.disabled = !!element.dataset.prevDisabled
      submit.textContent = action
    }
  }
  sheet.showModal()
  sheet.scrollTop = 0
  return form
}
sheet.addEventListener('cancel',ev=>{ if (saving) ev.preventDefault() })
sheet.addEventListener('close',()=>{ if (!sheet.open) sheet.replaceChildren() })
const confirmAction = (heading, text, label, action) => modal(heading,`<p>${e(text)}</p>`,label,action)
function mediaInput(video=false,kind='') {
  if (kind==='film') return '<label>Ajouter une vidéo du défilé<input type="file" name="files" accept="video/mp4"><small>MP4 · 60 Mo maximum</small></label>'
  if (kind==='portrait') return '<label>Ajouter un portrait de la créatrice<input type="file" name="files" accept="image/jpeg,image/png,image/webp"><small>JPEG, PNG ou WebP</small></label>'
  return `<label>Ajouter ${video?'des photos ou des vidéos':'des photos de référence'}
    <input type="file" name="files" multiple accept="image/jpeg,image/png,image/webp${video?',video/mp4':''}">
    <small>JPEG, PNG ou WebP · photos allégées sur cet appareil avant l’envoi${video?' · MP4 jusqu’à 60 Mo':''}</small></label>`
}
const uploads = new WeakMap()
async function upload(data) {
  const files = data.getAll('files').filter(file=>file.size>0)
  const media = []
  for (const file of files) {
    const isVideo = file.type==='video/mp4'
    if (file.size > (isVideo?60:40)*1024*1024) throw new Error('Fichier trop volumineux. Vérifiez la taille des médias.')
  }
  for (const file of files) {
    $('button[type=submit]',sheet).textContent = `Import ${media.length+1} sur ${files.length}…`
    if (!uploads.has(file)) {
      if (file.type==='video/mp4') {
        const part = 3.5*1024*1024
        let film = {id:''}
        for (let i=0; i*part<file.size; i++) {
          const fd = new FormData()
          fd.set('i',i); fd.set('taille',file.size); fd.set('id',film.id)
          fd.set('part',file.slice(i*part,(i+1)*part),'partie')
          film = await api('film',fd)
        }
        uploads.set(file,film)
      } else {
        const fd = new FormData()
        fd.set('file',await reduire(file,2000,.88),'photo.jpg')
        fd.set('thumb',await reduire(file,640,.8),'petite.jpg')
        uploads.set(file,await api('upload',fd))
      }
    }
    media.push(uploads.get(file))
  }
  return media
}
async function save(kind,entry,route,notice='Enregistré.') {
  const result = await api(kind+(entry.id?'/'+enc(entry.id):''),entry,entry.id?'PUT':'POST')
  await refresh(route ? linkTo(route,result.id) : '',notice)
}
function clientFields(c={}) {
  return `${input('name','Nom et prénom',c.name,'text','required maxlength="200"')}
    <div class="grid">${input('phone','Téléphone avec indicatif',c.phone,'tel')}${input('email','Adresse e-mail',c.email,'email')}</div>
    ${input('address','Adresse',c.address)}`
}
function editClient(c={}) {
  modal(c.id?'Modifier le client':'Nouveau client',clientFields(c) +
    area('notes','Notes privées',c.notes) + area('models','Modèles et préférences',c.models) + mediaInput(),
    'Enregistrer la fiche',async data=>{
      const fieldsClient = fields(data,'name','phone','email','address','notes','models')
      if (!fieldsClient.name || (!fieldsClient.phone && !fieldsClient.email)) throw new Error('Indiquez le nom et un numéro de téléphone ou une adresse e-mail.')
      await save('clients',{...c,...fieldsClient,measurements:c.measurements || [],media:[...(c.media||[]),...await upload(data)]},'clients')
    })
}
function addMeasures(c) {
  const body = Object.entries(sections).map(([title,labels],i)=>`<details ${i?'':'open'}><summary>${e(title)}</summary>
    <div class="measures">${labels.map(label=>input(label,label,'','number','inputmode="decimal" min="0.1" max="500" step="0.1"')).join('')}</div></details>`).join('')
  modal('Nouvelle prise de mesures',
    `<p>${e(c.name)} · en centimètres</p>`+input('date','Date de la prise',day(),'date','required')+
    `<p class="small muted">Remplissez les sections utiles. Les prises précédentes restent dans l’historique.</p><div>${body}</div>`+
    area('notes','Autres mesures et remarques'), 'Ajouter à l’historique',async data=>{
      const values = {}
      for (const key of Object.values(sections).flat()) if (get(data,key)) values[key]=get(data,key)
      if (!Object.keys(values).length && !get(data,'notes')) throw new Error('Ajoutez au moins une mesure ou une remarque.')
      await save('clients',{...c,measurements:[...(c.measurements||[]),{...fields(data,'date','notes'),values}]},'','Mesures enregistrées.')
    })
  $('form',sheet).addEventListener('invalid',ev=>{const parent=ev.target.closest('details'); if(parent) parent.open=true},{capture:true})
}

const clientsList = () => [...state.clients].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(c=>[c.id,[c.name,c.phone || c.email].filter(Boolean).join(' · ')])
const commonOrderFields = o => input('title','Modèle ou tenue',o.title,'text','required maxlength="200"') +
  `<div class="grid">${select('stage','Étape',stages,o.stage)}${input('due','Livraison prévue',o.due,'date')}</div>
  <div class="grid">${input('total','Prix convenu',o.total || '','number','min="0" step="0.01" inputmode="decimal"')}${input('currency','Devise',o.currency || 'FCFA','text','required maxlength="12"')}</div>`+
  area('notes','Détails, tissu et notes',o.notes)
const firstAppointment = () => `<div class="stack rule"><h3>Premier rendez-vous</h3>
  <p class="muted small">Facultatif. Indiquez une date pour l’ajouter à l’agenda.</p>
  ${input('appointmentDate','Date et heure','','datetime-local')}${input('appointmentTitle','Objet','Prise de mesures')}</div>`
function orderFields(data,o={}) {
  const appointments = [...(o.appointments || [])]
  if (get(data,'appointmentDate')) appointments.push({date:get(data,'appointmentDate'),title:get(data,'appointmentTitle') || 'Rendez-vous', done:false})
  return {...o,...fields(data,'clientId','title','due','currency','stage','notes'),
    total:Number(get(data,'total')),payments:o.payments || [],appointments,media:o.media || []}
}
function editOrder(o={}) {
  if (!state.clients.length) {
    confirmAction('Votre première commande','Ajoutez d’abord une fiche pour rattacher cette commande à un client.','Ajouter un client',()=>editClient())
    return
  }
  modal(o.id?'Modifier la commande':'Nouvelle commande',
    (o.id?`<p><b>${e(clientName(o))}</b></p>`:select('clientId','Client',[['','Choisir une fiche'],...clientsList()],o.clientId,'required'))+
    commonOrderFields(o) + mediaInput() + (o.id?'':firstAppointment()),
    'Enregistrer la commande',async data=>{
      const next = orderFields(data,o)
      if (o.id) next.clientId = o.clientId
      next.media = [...next.media,...await upload(data)]
      await save('orders',next,'commandes')
    })
}
function acceptRequest(r) {
  const match = state.clients.find(c => (norm(r.phone) && norm(c.phone)===norm(r.phone)) || (norm(r.email) && c.email?.toLowerCase()===r.email.toLowerCase()))
  const note = Object.entries({Demande:r.wish,Occasion:r.occasion,Date:date(r.date)||r.date,Couleurs:r.colors,Tissu:r.fabric,Budget:r.budget,'Mesures indiquées':r.measurements,Disponibilités:r.availability,Notes:r.notes}).filter(([,v])=>v).map(([k,v])=>k+' · '+v).join('\n')
  const form = modal('Valider la demande',
    `<p>${e([r.name,r.phone || r.email].join(' · '))}</p>
    ${match?'<p class="hint">Une fiche correspond à ces coordonnées. Vérifiez le nom avant de confirmer l’association.</p>':''}`+
    select('clientId','Associer à une fiche',[['','Créer un nouveau client'],...clientsList()],match?.id || '')+
    `<fieldset class="stack" id="new-client">${clientFields(r)}</fieldset>
    <h3 class="rule">Commande</h3>`+
    commonOrderFields({title:(/Modèle repéré : (.+)/.exec(r.notes||'')?.[1] || r.wish || '').slice(0,90),due:r.date,notes:note})+
    firstAppointment()+`<p class="small muted">La photo d’inspiration sera jointe à la commande si elle a été fournie.</p>`,
    'Valider et créer la commande',async data=>{
      const clientId = get(data,'clientId')
      const client = clientId ? undefined : {...fields(data,'name','phone','email','address'),notes:'',models:'',media:[],measurements:[]}
      if (client && (!client.name || (!client.phone && !client.email))) throw new Error('Indiquez un nom et un téléphone ou une adresse e-mail.')
      const result = await api(`requests/${enc(r.id)}/accept`,{clientId,client,order:orderFields(data),rev:r.rev})
      await refresh(linkTo('commandes',result.order.id),'Demande validée, commande enregistrée.')
    })
  const selectClient = form.elements.clientId
  const newClient = $('#new-client',form)
  selectClient.onchange = () => { newClient.disabled = newClient.hidden = !!selectClient.value }
  selectClient.onchange()
}
function appointment(o,index) {
  const previous = o.appointments || []
  const a = previous[index] || {}
  modal(a.date?'Modifier le rendez-vous':'Nouveau rendez-vous',
    input('title','Objet',a.title || 'Essayage','text','required')+input('date','Date et heure',a.date,'datetime-local','required')+
    `<p class="small muted">Ce rappel figurera dans l’agenda de l’atelier.</p>`,
    'Enregistrer le rendez-vous', async data=>{
      const next = [...previous]
      next[index ?? next.length] = {...fields(data,'date','title'),done:!!a.done}
      await save('orders',{...o,appointments:next},'','Rendez-vous enregistré.')
    })
}
function payment(o) {
  modal('Nouvel encaissement',
    `<p>${e(o.title)} · ${e(clientName(o))}</p>${o.total?`<p class="hint">Solde actuel · ${e(money(o,balance(o)))}</p>`:''}`+
    input('amount','Montant reçu en '+o.currency,'','number','min="0.01" inputmode="decimal" step="0.01" required')+
    input('date','Date',day(),'date','required')+ input('note','Motif ou mode de paiement',paid(o)?'Règlement':'Acompte')+
    check('confirmed','Je confirme avoir reçu ce montant.'),'Enregistrer le versement',async data=>{
      if (!data.has('confirmed')) throw new Error('Confirmez l’encaissement avant de l’enregistrer.')
      const entry = {...fields(data,'date','note'),amount:Number(get(data,'amount'))}
      await save('orders',{...o,payments:[...(o.payments||[]),entry]},'','Versement ajouté.')
    })
}
function editCreation(c={}) {
  const media = c.media || []
  const special = c.kind && c.kind!=='piece', choix3D = !special && !c.statique // pieces delivered with the site have their own fixed place
  const tagList = categories.map(t=>check('tags',t,(c.tags||[]).includes(t),t)).join('')
  const form = modal(c.id?'Modifier la création':'Nouvelle création',
    input('title','Nom de la création',c.title,'text','required maxlength="200"')+
    (special ? `<p class="hint">Contenu de la maison · ${e(c.category)}</p>` :
      select('category','Catégorie principale',['À vérifier',...categories],c.category || 'À vérifier')+
      `<details><summary>Autres catégories</summary><div class="checks">${tagList}</div></details>`)+
    area('description','Description',c.description,'maxlength="2000"')+
    mediaInput(true,c.kind)+
    `<fieldset id="cover-field"><legend>Choisir la couverture</legend><div class="preview" id="covers"></div></fieldset>
    <div>${check('published',c.published?'Garder la création publiée':'Publier sur le site',c.published)}
    ${choix3D?check('visite','Montrer dans la visite 3D',c.visite!==false):''}</div>
    ${choix3D?'<p class="hint">La visite 3D montre les trois dernières créations publiées où cette case est cochée. Sans elle, la création reste visible dans le vestiaire.</p>':''}
    <p class="hint">La publication rend tous les visuels de la fiche accessibles sur le site. Vérifiez l’origine et les autorisations. </p>`,
    'Enregistrer la création',async data=>{
      const published = data.has('published')
      const category = special?c.category:get(data,'category')
      if (published && category==='À vérifier') throw new Error('Choisissez une catégorie avant publication.')
      for (const f of data.getAll('files').filter(file=>file.size)) {
        if (c.kind==='film' && f.type!=='video/mp4') throw new Error('Choisissez une vidéo MP4 pour le défilé.')
        if (c.kind==='portrait' && !f.type.startsWith('image/')) throw new Error('Choisissez une photo pour le portrait.')
      }
      const nextMedia = [...media,...await upload(data)]
      if (!nextMedia.length) throw new Error('Ajoutez au moins une photo ou une vidéo.')
      const cover = nextMedia[Number(get(data,'cover'))] || nextMedia[0]
      await save('creations',{...c,...fields(data,'title','description'),category,
        tags:special?(c.tags||[]):data.getAll('tags').filter(t=>t!==category),media:nextMedia,cover:cover.id,
        kind:c.kind || 'piece',published,visite:choix3D?data.has('visite'):c.visite},'creations')
    })
  let local = []
  function release(){ local.forEach(url=>URL.revokeObjectURL(url)); local=[] }
  function drawCovers() {
    const current = $('input[name=cover]:checked',form)?.value
    const index = special && form.elements.files.files.length?media.length:current!==undefined && Number(current)<media.length?Number(current):Math.max(0,media.findIndex(m=>m.id===c.cover))
    release()
    const sources = media.map(m=>({src:mediaUrl(m,m.type==='image'?'/thumb':''),video:m.type==='video'}))
    for (const file of form.elements.files.files) {
      const url = URL.createObjectURL(file)
      local.push(url)
      sources.push({src:url,video:file.type==='video/mp4'})
    }
    $('#cover-field',form).hidden = sources.length===0
    $('#covers',form).innerHTML = sources.map(({src,video},i)=>`<figure>
      ${video?`<video preload="metadata" playsinline controls src="${e(src)}"></video>`:`<img src="${e(src)}" alt="Visuel ${i+1}">`}
      <label class="check"><input name="cover" type="radio" value="${i}" ${i===index?'checked':''}>${video?'Vidéo':'Photo'} ${i+1}</label></figure>`).join('')
  }
  form.elements.files.onchange = drawCovers
  sheet.addEventListener('close',release,{once:true})
  drawCovers()
}
function displayLink(url,isGift=false) {
  const dest = new URL(url,location.origin)
  const local = ['127.0.0.1','localhost','[::1]'].includes(dest.hostname)
  if (dest.origin!==location.origin) throw new Error('Adresse inattendue.')
  const form = modal(isGift?'Votre lien privé':'Lien permanent',
    `<p>${isGift?'Gardez ce lien confidentiel. Le prochain passage sera décompté à l’ouverture volontaire de l’écrin.':'Partagez ce formulaire pour recevoir les demandes dans l’atelier.'}</p>
    ${local?'<p class="hint">Version locale. Ce lien fonctionne uniquement sur cet ordinateur.</p>':''}
    <label>${isGift?'Lien à usage unique':'Lien du formulaire'}<input type="text" name="url" readonly value="${e(dest.href)}"></label>
    <div class="actions">
      ${button('copy','Copier','copy','','btn primary')}
      ${!isGift&&navigator.share ? button('share','Partager','share'):''}
      <a class="btn" target="_blank" rel="noopener noreferrer" href="${e(dest.href)}">${icon('open')}Ouvrir</a>
    </div><p class="small muted" role="status" id="link-status"></p>`)
  const input = form.elements.url
  $('[data-action=copy]',form).onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value)
      $('#link-status',form).textContent='Lien copié.'
    } catch {
      input.focus()
      input.select()
      $('#link-status',form).textContent='Sélectionnez Copier pour conserver ce lien.'
    }
  }
  const share = $('[data-action=share]',form)
  if (share) share.onclick = async () => {
    try { await navigator.share({title:'Grâce Fashion · Demande sur mesure',url:input.value}) }
    catch (err) { if(err.name!=='AbortError') $('#link-status',form).textContent='Le partage est indisponible. Copiez le lien.' }
  }
}
async function gift() {
  const n = state.gift.used
  const latest = await api('atelier')
  if (!state) return
  if (latest.gift.used!==n) {
    await refresh('','Le compteur a changé. Vérifiez le prochain passage.')
    return
  }
  modal(giftStep(n),
    `<p>Ce lien est réservé ${n===2?'à la destinataire.':'à votre essai.'} La création d’un lien ne décompte aucun passage.</p>
    <p class="hint">Tout lien préparé précédemment sera désactivé.</p>`+
    input('password','Confirmez votre mot de passe','','password','required autocomplete="current-password"'),
    'Créer le lien privé',async data=>{
      const result = await api('gift',{password:data.get('password'),expectedUsed:n})
      displayLink(result.url,true)
    })
}
function password() {
  modal('Changer le mot de passe',input('password','Mot de passe actuel','','password','required autocomplete="current-password"')+
    input('newPassword','Nouveau mot de passe · 12 caractères minimum','','password','required minlength="12" maxlength="256" autocomplete="new-password"')+
    input('repeat','Confirmez le nouveau mot de passe','','password','required autocomplete="new-password"')+
    `<p class="hint">Les autres sessions seront fermées et tout lien cadeau en attente sera annulé.</p>`,
    'Changer le mot de passe',async data=>{
      if(data.get('newPassword')!==data.get('repeat')) throw new Error('Les mots de passe ne correspondent pas.')
      await api('password',{password:data.get('password'),newPassword:data.get('newPassword')})
      await refresh('','Mot de passe modifié.')
    })
}
// Shown after each login until the password handed over with the workshop has been replaced.
function premierMotDePasse(actuel) {
  modal('Créez votre mot de passe',`<p>Bienvenue dans votre atelier. Choisissez un mot de passe que vous seule connaissez. Une petite phrase est facile à retenir.</p>`+
    input('newPassword','Votre mot de passe · 12 caractères minimum','','password','required minlength="12" maxlength="256" autocomplete="new-password"')+
    input('repeat','Écrivez-le une deuxième fois','','password','required autocomplete="new-password"')+
    `<p class="hint">Vous pouvez fermer cette fenêtre et le faire plus tard. Un lien cadeau en attente sera annulé.</p>`,
    'Créer mon mot de passe',async data=>{
      if(data.get('newPassword')!==data.get('repeat')) throw new Error('Les deux mots de passe ne sont pas pareils.')
      await api('password',{password:actuel,newPassword:data.get('newPassword')})
      await refresh('','Votre mot de passe est créé.')
    })
}
function contact() {
  modal('Numéro WhatsApp du site',input('whatsapp','Numéro avec indicatif',state.whatsapp?'+'+state.whatsapp:'','tel','placeholder="+228 …"')+'<p class="hint">Ce numéro est public. Laissez vide pour garder celui prévu à la création du site.</p>',
    'Enregistrer',async data=>{
      await api('contact',{whatsapp:get(data,'whatsapp')})
      await refresh('','Numéro enregistré.')
    })
}
const verdict = {ok:'fonctionne', refusee:'refusée par le service, vérifiez-la', injoignable:'enregistrée, mais le service ne répond pas'}
function cles() {
  const etat = f => f.source==='netlify' ? 'Fournie par l’hébergeur' : f.source ? 'Une clé est enregistrée. Laissez vide pour la garder.' : 'Aucune clé pour le moment.'
  modal('Clés d’intelligence artificielle',
    Object.entries(state.ia).map(([k,f],i)=>`<div class="stack tight">${input(k,`Clé ${f.nom} · ${i?'relais':'premier choix'}`,'','password','autocomplete="off" spellcheck="false" maxlength="300"')}<small>${e(etat(f))}</small>${f.source==='atelier'?check('retirer-'+k,'Retirer cette clé'):''}</div>`).join('')+
    input('password','Confirmez votre mot de passe','','password','required autocomplete="current-password"')+
    '<p class="hint">Les clés sont chiffrées sur le serveur et ne s’affichent plus jamais. Les noms, numéros et adresses sont retirés avant chaque envoi. Selon leur formule, ces services peuvent conserver les textes reçus.</p>',
    'Enregistrer et tester',async data=>{
      const envoi = {password:data.get('password')}
      for (const k of Object.keys(state.ia)) { if (data.has('retirer-'+k)) envoi[k]=null; else if (get(data,k)) envoi[k]=get(data,k) }
      const {essai} = await api('ia',envoi)
      const bilan = Object.entries(essai).map(([k,v])=>`${state.ia[k].nom} : ${verdict[v]}.`).join(' ')
      await refresh('',bilan || 'Réglages enregistrés.')
    })
}
async function resume(c) {
  const zone = $('#resume')
  zone.innerHTML = '<p class="muted">Lecture de la fiche…</p>'
  try {
    const r = await api(`clients/${enc(c.id)}/resume`,{})
    const liste = (nom,l) => l.length ? `<div><h3>${nom}</h3><ul>${l.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>` : ''
    zone.innerHTML = `<p>${e(r.essentiel)}</p>${liste('Préférences',r.preferences)}${liste('À surveiller',r.attention)}${liste('À demander',r.questions)}<p class="hint">Brouillon préparé par ${e(r.par)}. Vérifiez chaque mesure dans la fiche.</p>`
  } catch (err) { zone.innerHTML = `<p class="error">${e(err.message)}</p>` }
}
function chat(person,o,r) {
  const appointment = o && (o.appointments||[]).filter(a=>!a.done&&a.date.slice(0,10)>=day()).sort((a,b)=>a.date.localeCompare(b.date))[0]
  const templates = [
    ['Contact',`Bonjour ${person.name}, c’est Grâce Fashion. Quand seriez-vous disponible pour échanger sur votre projet de couture ?`]
  ]
  if (r) templates.unshift(['Demande',`Bonjour ${person.name}, merci pour votre demande chez Grâce Fashion. Pourrions-nous convenir d’un rendez-vous pour en parler ?`])
  if (o) {
    templates.unshift(['Commande',`Bonjour ${person.name}, voici des nouvelles de votre commande « ${o.title} » chez Grâce Fashion. ${finished(o)?'Merci pour votre confiance !':'Étape actuelle · '+o.stage+'.'}`])
    if (appointment) templates.unshift(['Rendez-vous',`Bonjour ${person.name}, petit rappel pour votre rendez-vous chez Grâce Fashion le ${date(appointment.date,true)} (${appointment.title}). Pouvez-vous me confirmer votre présence ?`])
    if (balance(o)>0) templates.push(['Solde',`Bonjour ${person.name}, je vous confirme le solde de votre commande « ${o.title} » chez Grâce Fashion, soit ${money(o,balance(o))}. Merci pour votre confiance.`])
  }
  const form = modal('Préparer un message',
    input('phone','Numéro avec indicatif international',person.phone,'tel','required')+
    select('template','Modèle',templates.map(([name])=>name))+
    area('message','Message à relire',templates[0][1],'required')+
    '<p class="hint">Le numéro et le texte seront transmis à WhatsApp à l’ouverture. Vous devrez encore confirmer l’envoi dans WhatsApp.</p>',
    'Ouvrir WhatsApp',data=>{
      const phone = get(data,'phone').replace(/\D/g,'').replace(/^00/,'')
      if (!/^[1-9]\d{6,14}$/.test(phone) || !get(data,'message')) throw new Error('Vérifiez le message et le numéro avec son indicatif international.')
      window.open(`https://wa.me/${phone}?text=${enc(get(data,'message'))}`,'_blank','noopener,noreferrer')
      sheet.close()
    })
  form.elements.template.onchange=()=>{form.elements.message.value=templates[form.elements.template.selectedIndex][1]}
}

async function execute(action,id) {
  const [key,index] = id.split(':')
  const c = byId(state.clients,key), o = byId(state.orders,key), r = byId(state.requests,key), piece = byId(state.creations,key)
  switch (action) {
    case 'close': sheet.close(); break
    case 'refresh': await refresh('','Atelier actualisé.'); break
    case 'form-link': displayLink(state.formUrl); break
    case 'logout':
      await api('logout',{})
      history.replaceState(null,'',location.pathname)
      lock(''); break
    case 'password': password(); break
    case 'gift': await gift(); break
    case 'backup': confirmAction('Nouvelle sauvegarde','Une copie du carnet sera ajoutée à la liste.','Créer la copie',async()=>{
      await api('backups',{})
      await refresh('','Sauvegarde créée.')
    }); break
    case 'restore': modal('Revenir à cette copie',`<p>Les fiches, commandes, demandes et créations reprendront l’état de cette copie. L’état actuel est d’abord sauvegardé.</p>`+input('password','Confirmez votre mot de passe','','password','required autocomplete="current-password"'),'Revenir à cette copie',async data=>{
      await api(`backups/${enc(id)}/restore`,{password:data.get('password')})
      await refresh('','Copie rétablie.')
    }); break
    case 'ia': cles(); break
    case 'contact': contact(); break
    case 'resume': await resume(c); break
    case 'accept': acceptRequest(r); break
    case 'archive': confirmAction('Archiver la demande','La demande restera consultable dans les archives. Aucune commande ne sera créée.','Archiver',async()=>{
      await api(`requests/${enc(id)}/archive`,{rev:r.rev})
      await refresh('#demandes','Demande archivée.')
    }); break
    case 'client-edit': editClient(c); break
    case 'measures': addMeasures(c); break
    case 'order-edit': editOrder(o); break
    case 'order-client': editOrder({clientId:c.id}); break
    case 'appointment': appointment(o); break
    case 'appointment-edit': appointment(o,Number(index)); break
    case 'reminder': exportReminder(o,Number(index)); break
    case 'appointment-done':
      await save('orders',{...o,appointments:o.appointments.map((a,i)=>i===Number(index)?{...a,done:!a.done}:a)},'','Rendez-vous actualisé.')
      break
    case 'progress': {
      const stage = stages[stages.indexOf(o.stage)+1]
      confirmAction('Faire avancer la commande',`Passer « ${o.title} » à l’étape « ${stage} » ?`,'Confirmer',()=>save('orders',{...o,stage},'','Étape mise à jour.'))
      break
    }
    case 'payment': payment(o); break
    case 'chat-client': chat(c); break
    case 'chat-request': chat(r,null,r); break
    case 'chat-order': chat(clientFor(o),o); break
    case 'creation-edit': editCreation(piece); break
    case 'studio': await api(`media/${enc(key)}/studio`,{original:index==='1'}); await refresh('',index==='1'?'Photo d’origine remise.':'Fond studio remis.'); break
    case 'creation-delete':
      confirmAction('Supprimer ce modèle',`« ${piece.title} » sera retiré du site et de l’atelier${piece.statique?'':', et ses photos seront effacées'}. C’est définitif. Pour le garder sans le montrer, choisissez plutôt « Masquer sur le site ».`,
        'Supprimer',async()=>{
          await api(`creations/${enc(piece.id)}/supprimer`,{rev:piece.rev})
          await refresh('#creations','Modèle supprimé.')
        })
      break
    case 'toggle':
      confirmAction(piece.published?'Masquer cette création':'Publier cette création',
        piece.published?'Cette création ne sera plus visible sur le site.':'Tous les visuels de cette fiche seront visibles sur le site. Confirmez que vous avez les autorisations nécessaires.',
        piece.published?'Masquer':'Publier',()=>save('creations',{...piece,published:!piece.published},'','Visibilité mise à jour.'))
      break
  }
}
document.addEventListener('click',async ev=>{
  if (!state || saving) return
  const filter = ev.target.closest('[data-filter]')
  if (filter) {
    filterState.filter = Number(filter.dataset.filter)
    document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===filter)))
    applyFilters()
    return
  }
  const b = ev.target.closest('[data-action]')
  if (!b || ['copy','share'].includes(b.dataset.action)) return
  b.disabled = true
  try { await execute(b.dataset.action,b.dataset.id || '') }
  catch (err) { if (state) notify(err.message,true) }
  finally { b.disabled=false }
})
document.addEventListener('input',ev=>{ if (ev.target.id==='search') applyFilters() })
window.addEventListener('hashchange',()=>{
  if (sheet.open) sheet.close()
  render()
})
window.addEventListener('pageshow',ev=>{
  if (ev.persisted) location.reload()
})
refresh().catch(err=>{ if (err.status!==401) lock(err.message) })
