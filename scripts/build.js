import {buildWeb} from './web.js'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {page} from './catalog.js'
import {groups,readme,sources} from './readme.js'
import {sections} from '../public/submission.js'
import {httpsUrl} from '../public/submission.js'

const scenes=JSON.parse(readFileSync('data/scenes.json','utf8'))
const ids=new Set()
for(const scene of scenes){
  if(!/^[a-z0-9-]+$/.test(scene.id)||ids.has(scene.id)||!Object.values(sections).includes(scene.category))
    throw Error('无效场景 ID、重复 ID 或分类')
  ids.add(scene.id)
  for(const key of ['source','demo','download','video','gallery','htmlFile','licenseLink','previewSource'])
    if(scene[key])httpsUrl(scene[key])
}
for(const scene of groups(scenes).flatMap(g=>g.visible)){
  const card='assets/readme/'+scene.id+'.webp'
  if(!existsSync(card)){
    const {makeCard}=await import('./thumbnail.js')
    await makeCard(scene,card)
  }
}
writeFileSync('index.html',page(scenes))
writeFileSync('README.md',readme(readFileSync('README.md','utf8'),scenes))
writeFileSync('assets/readme/sources.txt',sources(scenes))
console.log('网站与离线图鉴共',ids.size,'个场景，README 按分类展示',groups(scenes).map(g=>g.visible.length))
buildWeb(scenes,JSON.parse(readFileSync('config/site.json','utf8')))
