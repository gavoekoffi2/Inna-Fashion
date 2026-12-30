// Export strictement statique. La sélection est indépendante de la base de l'atelier.
import fs from 'node:fs'
import {join,resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
const root=resolve(import.meta.dirname,'..')
const source=resolve(process.env.GRACE_SOURCES||'D:/Grace-Prive')
const dir=resolve(source,'portfolio','Inna-Fashion')
if(dir.toLowerCase().startsWith((root+sep).toLowerCase()))throw Error('Export hors dépôt uniquement.')
const input=n=>fs.readFileSync(join(root,'web',n),'utf8')
const expected=[]
function out(name,bytes){
 const path=join(dir,name)
 fs.mkdirSync(dirname(path),{recursive:true})
 fs.writeFileSync(path,bytes)
 expected.push(name)
}
const html=input('index.html').replace(/<dialog id="formDialog"[\s\S]*?<\/dialog>/,'').replace(/<dialog id="gift".*?<\/dialog>/,'')
 .replace(/<section id="invitation"[\s\S]*?<\/section>/,'')
 .replace(/<a class="textlink"[^>]+>.*?<\/a>/,'<a class="textlink" href="#defile">Découvrir le film <svg><use href="#arrow"/></svg></a>')
 .replace(/<a href="\/demande" class="button dark">.*?<\/a>/,'')
 .replace(/<link href="\/cadeau.css" rel="stylesheet">/,'')
 .replace('href="/demande">Sur mesure','href="#creations">Portfolio')
 .replace('<a href="/atelier">Espace atelier</a>','<a href="#accueil">Haut de page ↑</a>')
 .replace('et confiez votre projet à l’atelier','de la maison')
 .replace('et envoyer une demande','')
 .replace(/Le défilé/g,'Le film').replace('Le <em>défilé</em>','Le <em>film</em>')
 .replace('Défilé de la maison Grâce Fashion, film muet','Matières en mouvement, film muet de Grâce Fashion')
 .replace('Suivez le mouvement du tissu, le tombé des tenues et les jeux de motifs au fil des pas.','Broderies dorées, imprimés et anses tressées. Un regard de près sur les matières de la maison.')
 .replace('Repérez ce qui vous plaît pour votre tenue.','De la broderie aux anses tressées.')
 .replace('Le vestiaire','Portfolio').replace('© Grâce Fashion 2027','© Grâce Fashion')
 .replace('<head>','<head><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; base-uri \'none\'; object-src \'none\'; form-action \'none\'">')
 .replaceAll('href="/','href="./').replaceAll('src="/','src="./')
out('index.html',html)
const css=input('maison.css').replaceAll("url('/","url('./").replace(/#formDialog\{width:min[\s\S]*?(?=@media\(max-aspect)/,'').replaceAll(',#formDialog','').replaceAll('#formDialog','')
 .replaceAll(/#invitation[^\n]*\n/g,'\n')
out('maison.css',css+'\n'+
 '.hero-images{top:max(14%,100px);left:44%;right:0}.hero-images img:first-child{object-position:center bottom}.hero-images img:nth-child(2){height:83%;top:5%;filter:drop-shadow(0 35px 17px #1d07194d)}\n'+
 '@media(max-width:760px) and (orientation:portrait){.hero-images{top:max(11%,90px);left:-6%;right:-6%;height:min(75%,140vw)}.hero-images img:first-child{object-position:center top}.hero-images img:nth-child(2){top:0;height:85%;mask-image:linear-gradient(#000 60%,transparent 100%)}}\n'+
 '@media(max-width:1000px){.look:nth-child(3){grid-column:1/-1;width:70%;margin:auto}.look:nth-child(3) .photo{aspect-ratio:1}}\n')
for(const n of ['gf.svg','grain.svg'])out(n,input(n))
out('fonts.css',input('fonts.css').replaceAll("url('/","url('./"))
const font=n=>fs.readFileSync(join(root,'node_modules','@fontsource-variable',n))
for(const family of ['bodoni-moda','manrope'])out('fonts/'+family+'-LICENSE.txt',font(family+'/LICENSE'))
out('fonts/manrope.woff2',font('manrope/files/manrope-latin-wght-normal.woff2'))
out('fonts/bodoni.woff2',font('bodoni-moda/files/bodoni-moda-latin-standard-normal.woff2'))
out('fonts/italic.woff2',font('bodoni-moda/files/bodoni-moda-latin-standard-italic.woff2'))
const data=[
 ['Bleu royal','Homme',['bleu','broderie'],'Une tunique bleu profond assortie au pantalon. Le motif brodé en fil doré se prolonge sur le poignet.'],
 ['Anses tressées','Sacs',['indigo','ebene'],'Des imprimés aux motifs géométriques soulignés de tressages naturels et de poignées rondes.'],
 ['Fleurs de satin','Coiffes',['fleurs'],'Des fleurs de couleur, plissées et nouées pour habiller les cheveux.'],
 ['La créatrice','Maison',['portrait'],'','portrait'],
 ['Matières en mouvement','Film',['film'],'','film']
].map(([title,category,ids,description,kind='piece'],i)=>({title,category,kind,description,featured:i<2,cover:ids[0],tags:i===1||i===2?['Accessoires']:[],media:ids.map(id=>({id,type:id==='film'?'video':'image',hero:['bleu','indigo'].includes(id),poster:id==='film'}))}))
const js=input('maison.js').replace(/^import .*cadeau.*$/m,'')
 .replace(/const mediaURL=.*$/m,"const mediaURL=(m,what='display')=>'./images/'+(m.type==='video'?(what==='thumb'?'affiche.webp':'matieres.mp4'):m.id+(what==='hero'?'-couverture':'')+'.webp')")
 .replace(",form=$('#formDialog'),request=$('#request')",'').replace('[detail,form]','[detail]')
 .replace(/function showForm[\s\S]*?fetch\('\/api\/catalogue'\).*?data=>\{/,'Promise.resolve('+JSON.stringify(data)+').then(data=>{')
 .replace(/const cats=.*$/m,"const cats=['Toutes','Homme','Sacs','Coiffes','Accessoires']")
out('maison.js',js)
const photo=i=>join(source,'photos','p'+i+'.jpg')
const edited=name=>join(source,'outils',name)
async function webp(name,img,max=1280){
 const buf=await img.resize({width:max,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer()
 const meta=await sharp(buf).metadata()
 if(meta.exif||meta.xmp||meta.iptc)throw Error('Métadonnées présentes')
 out('images/'+name+'.webp',buf)
}
await webp('bleu',sharp(photo(22)),1024)
await webp('broderie',sharp(photo(22)).extract({left:1310,top:962,width:585,height:878}),800)
await webp('bleu-couverture',sharp(edited('hero22.png')).extract({left:163,top:0,width:1020,height:1220}),1020)
await webp('indigo',sharp(photo(23)),984)
await webp('ebene',sharp(photo(24)),830)
await webp('fleurs',sharp(edited('grade26.jpg')),820)
// Le coin haut gauche du décor contient une affiche de groupe, écartée du cadrage.
await webp('portrait',sharp(edited('grade41.jpg')).extract({left:189,top:0,width:851,height:720}))
const alpha=await sharp(join(source,'photos','alpha23.png')).removeAlpha().greyscale().raw().toBuffer()
const bag=await sharp(photo(23)).extract({left:87,top:48,width:1204,height:1600}).removeAlpha().png().toBuffer()
await webp('indigo-couverture',sharp(bag).joinChannel(alpha,{raw:{width:1204,height:1600,channels:1}}),910)
const film=join(source,'montage','public','film.mp4')
const report=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',film],{windowsHide:true}))
if(report.streams.length!==1||report.streams[0].codec_name!=='h264'||/location|latitude|longitude|GPS|WhatsApp|[A-Z]:\\/i.test(JSON.stringify([report.format.tags,report.streams])))throw Error('Média non conforme')
out('images/matieres.mp4',fs.readFileSync(film))
await webp('affiche',sharp(join(source,'montage','public','poster.webp')))
out('.nojekyll','')
const existing=fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
if(existing.length!==expected.length)throw Error('Fichiers inattendus dans le répertoire de diffusion.')
const manifest=expected.sort().map(name=>{
 const bytes=fs.readFileSync(join(dir,name))
 if(/\.(html|js|css)$/.test(name)&&/\/api\/|cadeau|ouverture|surprise|request|\/atelier|\/demande|formDialog|whatsapp|password|<input|<form|token|wa\.me\b/i.test(bytes.toString().replaceAll('requestFullscreen','')))throw Error('Référence privée dans '+name)
 return {name,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
})
fs.writeFileSync(join(source,'portfolio','manifeste.json'),JSON.stringify(manifest,null,2))
console.log(manifest.length+' fichiers · '+manifest.reduce((sum,f)=>sum+f.size,0)+' octets')
