import fs from 'node:fs'
import {join} from 'node:path'
import {put,all,file,saveFile,mediaDir,db,tx} from '../store.mjs'
import {ingest} from '../media.mjs'
const source=process.env.GRACE_SOURCES||'D:/Grace-Prive'
const src=join(source,'sources'), processed=join(source,'photos'), edits=join(source,'outils'), cut=join(source,'montage')
if(all('creations').length||db.prepare('SELECT count(*) n FROM files').get().n)throw Error('Import initial uniquement, utilisez un espace vierge.')
const names=fs.readdirSync(src)
const media={}
for(let i=1;i<=44;i++){
 const code='p'+String(i).padStart(2,'0'),f=names.find(n=>n.startsWith(code+'.'))
 if(!f)throw Error('Original manquant '+code)
 const corrected=[join(processed,code+'.jpg'),join(edits,'grade'+i+'.jpg')].find(n=>fs.existsSync(n))
 const marked=[20,22,13].includes(i)?join(edits,'hero'+i+'.png'):null
 media[i]=await ingest(fs.readFileSync(join(src,f)),{scope:i>41?'private':'catalogue',video:i>41,originalOnly:i>41,processed:corrected,hero:marked})
}
const master=join(cut,'film.mp4')
media[45]=await ingest(fs.readFileSync(master),{scope:'catalogue',video:true,processed:master,poster:join(cut,'poster.webp')})
const film=file(media[45].id)
film.mobile=film.id+'-mobile.mp4'
fs.copyFileSync(join(cut,'film-mobile.mp4'),join(mediaDir,film.mobile))
saveFile(film)
const pieces=[
 ['Vert et or','Dot et cérémonies',[20,21,18],'Des manches en dentelle perlée, un corsage vert doré et une jupe à motifs en zigzag.',['Femme','Mariage'],true],
 ['Bleu royal','Homme',[22],'Une tunique bleu profond assortie au pantalon. La broderie dorée descend sur un côté et souligne le poignet.',[],true],
 ['Anses tressées','Sacs',[23,24],'Des anses rondes et un tressage naturel sur deux imprimés contrastés.',['Accessoires']],
 ['Éclat ivoire','Robes de soirée',[13,12],'Une robe courte aux manches amples, rehaussée de fleurs sur le décolleté.',['Femme','Mariage'],true],
 ['Bleus complices','Ensembles coordonnés',[3,2,4],'Des jeux de bleu et de turquoise déclinés en plusieurs coupes pour une tenue coordonnée.',['Femme','Homme','Dot et cérémonies']],
 ['Noir et or','Dot et cérémonies',[5,1],'Les fines lignes dorées du motif se répondent sur deux silhouettes en noir.',['Homme','Femme','Ensembles coordonnés','Robes de soirée']],
 ['Fleurs de satin','Coiffes',[27,28,25,26],'Des fleurs plissées et des nœuds de couleur à porter dans les cheveux.',['Accessoires']],
 ['Duo fleuri','Enfant',[7,6],'Deux robes assorties aux tons de rose et de bleu, avec un volant sur les épaules.',['Ensembles coordonnés']],
 ['Terre et nuit','Homme',[11],'Le contraste d’un ensemble brun et d’une bande sombre à motifs clairs.'],
 ['Épaule dévoilée','Femme',[19,15,14,16],'Une robe asymétrique en imprimé bleu et orange, vue de face et de dos.'],
 ['Feuillage','Homme',[10],'Une chemise à motifs verts et violets portée sur un pantalon blanc.'],
 ['La créatrice','Maison',[41],'À la machine dans l’atelier de Grâce Fashion.',[],false,'portrait'],
 ['Le défilé','Défilé',[45],'Les créations en mouvement.',[],false,'film']
]
const hidden=[
 ['Tenue de remise de diplôme',[9]],['Groupe de cérémonie',[17]],['Ensemble ocre et noir',[29]],['Ensemble à grand chapeau',[30]],['Robe blanche · deux copies',[31,32]],['Robe orange et rose',[33]],['Trois robes coordonnées',[34]],['Autre signature visible',[35]],['Capture et référence',[36]],['Essayage bleu',[37]],['Tenue cuivrée',[8]],['Vert graphique',[38,39]],['Bleu lagon',[40]]
]
const nums=pieces.concat(hidden.map(([a,b])=>[a,'À vérifier',b])).flatMap(p=>p[2])
if(new Set(nums).size!==42||nums.length!==42)throw Error('Vérifier le classement')
tx(()=>{
 for(const [title,category,ids,description='',tags=[],featured=false,kind='piece'] of pieces.concat(hidden.map(([a,b])=>[a,'À vérifier',b,'Origine ou autorisation à vérifier avant toute diffusion.'])).reverse()){
  const m=ids.map(i=>media[i])
  put('creations',{title,category,media:m,cover:m[0].id,description,tags,featured,kind,published:category!=='À vérifier'})
 }
})
console.log('44 sources conservées, 1 montage, '+pieces.length+' fiches visibles et '+hidden.length+' à vérifier.')
