import {execFileSync} from 'node:child_process'
import {join,resolve,sep} from 'node:path'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const [archive,destination,previous]=process.argv.slice(2)
if(!archive||!destination)throw Error('node tools/restore.mjs <archive.zip> <nouveau-dossier> [dossier-serveur-actuel]')
const repo=resolve(import.meta.dirname,'..')
if((resolve(destination)+sep).toLowerCase().startsWith((repo+sep).toLowerCase())||fs.existsSync(destination))throw Error('Indiquez un nouveau dossier hors dépôt.')
let used=3
if(previous){
 const old=new DatabaseSync(join(previous,'atelier.sqlite'),{readOnly:true})
 used=Number(old.prepare("SELECT v FROM config WHERE k='used'").get()?.v||0)
 old.close()
}
execFileSync(process.env.PYTHON||'python',[join(repo,'tools','archive.py'),'restore',destination,archive,String(used)],{stdio:'inherit',windowsHide:true})
console.log('Restauration terminée dans un dossier distinct. Liens de surprise révoqués.')

