import {readFileSync} from 'node:fs'
import {card,esc} from '../public/card.js'
import {selectScenes} from '../public/scenes.js'

const read=name=>readFileSync('public/'+name,'utf8')
const image=(name,type='webp')=>'data:image/'+type+';base64,'+readFileSync('public/'+name).toString('base64')
export const safeJSON=data=>JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e')
export function application(){
  const modules=['submission.js','scenes.js','icons.js','card.js','app.js','form.js']
  return modules.map(name=>read(name)
    .replace(/^import \{[^}]+\} from '\.\/[^']+'\s*$/gm,'')
    .replace(/^export (?=function |const )/gm,'')).join('\n')
}

export function page(scenes) {
  const sorted=selectScenes(scenes)
  const images=new Map()
  for(const s of sorted){
    for(const [key] of s.photos){
      if(!/^[a-z0-9_-]+$/i.test(key))throw Error('Invalid image name')
      if(!images.has(key))images.set(key,image('images/'+key+'.webp'))
    }
  }
  const skyline=image('images/skyline.webp')
  const urlFor=key=>key==='skyline'?skyline:images.get(key)
  const cards=sorted.map((s,i)=>card(s,i,{urlFor})).join('\n')
  const covers=sorted.map(s=>s.photos[0]?.[0]||'skyline')
  for(const key of covers)images.delete(key)
  const script=`(()=>{
'use strict'
const scenes=${safeJSON(scenes)}
window.atlasImages=${safeJSON(Object.fromEntries(images))}
window.atlasImages.skyline=document.querySelector(".art img").src
const coverKeys=${safeJSON(covers)}
document.querySelectorAll("#results .card-cover img").forEach((img,i)=>{window.atlasImages[coverKeys[i]]=img.src})
${application()}
})()`
  const css=read('style.css').replace('url(contours.svg)','url("'+image('contours.svg','svg+xml')+'")')
  const credits=esc(readFileSync('assets/readme/credits.txt','utf8'))
  return read('index.html')
    .replace(/<link rel="preload".*>/,'')
    .replace(/<link rel="stylesheet".*>/,()=>'<style>'+css+'</style>')
    .replaceAll('mark.svg',image('mark.svg','svg+xml'))
    .replaceAll('images/skyline.webp',skyline)
    .replace('<script type="module" src="app.js"></script>','')
    .replace('<!-- catalog -->',()=>cards)
    .replace('</body>',()=>`<script>${script}</script>
<details class="wrap"><summary>项目署名与许可原文</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${credits}</pre></details></body>`)
}
