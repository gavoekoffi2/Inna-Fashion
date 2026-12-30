import fs from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import sharp from 'sharp'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'
import {mediaDir,saveFile,fail} from './store.mjs'
const run=promisify(execFile)
const path=n=>join(mediaDir,n)
export async function ingest(buffer,{scope='',video=false,processed,hero,poster,originalOnly=false}={}){
 const id=randomUUID()
 let meta={id,type:video?'video':'image',scope,created:Date.now()}
 if(video){
  if(buffer.subarray(4,8).toString()!=='ftyp')fail(400,'Utilisez une vidéo MP4.')
  meta.original=id+'-source.mp4'
  await fs.writeFile(path(meta.original),buffer)
  if(originalOnly){meta.display=meta.original}
  else{
   meta.display=id+'.mp4'
   try{
    if(processed)await fs.copyFile(processed,path(meta.display))
    else await run('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file','-f','mov','-i',path(meta.original),'-map','0:v:0','-an','-map_metadata','-1','-vf','scale=1080:1440:force_original_aspect_ratio=decrease:force_divisible_by=2:reset_sar=1,setsar=1','-c:v','libx264','-preset','veryfast','-crf','21','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',path(meta.display)],{windowsHide:true,timeout:240000})
   }catch{
    await Promise.all([meta.original,meta.display].map(n=>fs.rm(path(n),{force:true})))
    fail(422,'Vidéo illisible ou trop longue. Vérifiez le format MP4 et FFmpeg.')
   }
  }
  meta.export=meta.display
  if(poster){meta.thumb=id+'-poster.webp';await fs.copyFile(poster,path(meta.thumb))}
 }else{
  if(buffer.length>16*1024*1024)fail(413,'Photo trop lourde (16 Mo maximum).')
  const src=sharp(buffer,{limitInputPixels:50000000})
  const info=await src.metadata().catch(()=>null)
  if(!['jpeg','webp','png'].includes(info?.format)||info.pages>1)fail(400,'Photo JPEG, PNG ou WebP attendue.')
  meta.original=id+'-source.'+info.format
  meta.display=id+'.webp';meta.thumb=id+'-small.webp';meta.export=id+'.jpg'
  const img=(processed?sharp(processed):src).rotate().flatten({background:'#f3ede4'}).toColourspace('srgb')
  try{
   await img.clone().resize(1800,2048,{fit:'inside',withoutEnlargement:true}).webp({quality:91}).toFile(path(meta.display))
   await img.clone().resize(640,860,{fit:'inside',withoutEnlargement:true}).webp({quality:83}).toFile(path(meta.thumb))
   await img.clone().resize(1440,1600,{fit:'inside',withoutEnlargement:true}).jpeg({quality:91,mozjpeg:true}).toFile(path(meta.export))
   if(hero){meta.hero=id+'-portrait.webp';await sharp(hero).webp({quality:94,alphaQuality:96}).toFile(path(meta.hero))}
  }catch{fail(400,'Cette photo est illisible.')}
  await fs.writeFile(path(meta.original),buffer)
 }
 saveFile(meta)
 return {id,type:meta.type}
}
