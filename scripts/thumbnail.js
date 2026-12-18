import sharp from 'sharp'
import {esc} from '../public/card.js'

function truncate(text,limit){
  let chars='',width=0
  for(const c of text){
    width+=c.charCodeAt(0)<128?0.58:1
    if(width>limit)return chars+'…'
    chars+=c
  }
  return chars
}
export async function makeCard(scene,destination){
  const key=scene.photos[0]?.[0]||'skyline'
  if(!/^[\w-]+$/.test(key))throw Error('Invalid image')
  const cover=await sharp('public/images/'+key+'.webp').resize(508,274).png().toBuffer()
  const svg=(w,h,body)=>Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans CJK SC, sans-serif">${body}</svg>`)
  const info=svg(508,422,`
    <rect x="18" y="18" width="174" height="46" rx="12" fill="#102139" fill-opacity=".82"/>
    <text x="105" y="49" text-anchor="middle" fill="white" font-size="22">${esc(truncate(scene.platform,6))}</text>
    <circle cx="464" cy="43" r="25" fill="#fff" opacity=".95"/>
    <path d="M454 53l20-20m-20 0h20v20" fill="none" stroke="#102345" stroke-width="4"/>
    <text x="24" y="332" font-size="31" fill="#101e37" font-weight="bold">${esc(truncate(scene.name,11.2))}</text>
    <rect x="411" y="297" width="76" height="42" rx="9" fill="#edf3ff"/>
    <text x="449" y="326" text-anchor="middle" font-size="22" fill="#2257b3">${esc(scene.category)}</text>
    <text x="24" y="385" font-size="23" fill="#556884">${esc(truncate(scene.country+' · '+scene.location+'  /  '+scene.author,18))}</text>
    <rect x="1" y="1" width="506" height="420" rx="27" fill="none" stroke="#d8e1ee" stroke-width="2"/>`)
  const mask=svg(508,422,'<rect width="508" height="422" rx="28" fill="white"/>')
  const image=await sharp({create:{width:508,height:422,channels:4,background:'#ffffff'}})
    .composite([{input:cover,top:0,left:0},{input:info},{input:mask,blend:'dest-in'}]).png().toBuffer()
  await sharp(image).extend({left:12,right:12,top:12,bottom:12,background:'#00000000'}).webp({quality:93}).toFile(destination)
}
