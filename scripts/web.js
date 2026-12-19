import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {card,esc} from '../public/card.js'
import {icon} from '../public/icons.js'
import {sections,repo,site} from '../public/submission.js'
import {selectScenes} from '../public/scenes.js'
import {application,safeJSON} from './catalog.js'
import {base,scenePath,topicPath,topics,groupKey,cover,metadata,directory,sitemap,checkSettings} from './discovery.js'

const read=name=>readFileSync(name,'utf8')
const photo=k=>base+'images/'+k+'.webp'
const link=(path,text)=>`<a href="${base+path}">${esc(text)}</a>`
const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`
const brand=`<a href="${base}" class="brand"><img src="${base}mark.svg" width="36" height="36" alt="">SceneAtlas</a>`
const nav=Object.entries(sections).map(([key,name])=>link(topicPath(key),name)).join('')
const topicLinks=`<div class="wrap directory-nav">${nav}${link('guide/','模型选择指南')}${link('sitemap.xml','网站地图')}</div>`
const footer=`<footer>${topicLinks}<div class="wrap">${brand}<span>模型与渲染图版权归各项目作者所有</span>${link('#add','收录场景')}${link('#about','关于与署名')}</div></footer>`
function tiles(list){
  return `<div class="project-grid">${list.map((s,i)=>card(s,i,{urlFor:photo,permalink:base+scenePath(s)})).join('\n')}</div>`
}
function layout(info,content,style){
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${metadata(info)}
<link rel="icon" type="image/svg+xml" href="${base}mark.svg">
<link rel="stylesheet" href="${base+style}">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('atlas:theme')||'light'}catch{}</script>
<script defer src="${base}pages.js"></script>
</head>
<body class="reader">
<header><div class="wrap bar">${brand}<nav aria-label="分类">${nav}</nav>
<a href="${base}" class="secondary">${icon('search')}搜索场景</a></div></header>
<main class="wrap">
<div class="trail">${link('','场景图鉴')}${info.crumbs.map(([label,url],i)=>icon('next')+(i===info.crumbs.length-1?`<span>${esc(label)}</span>`:link(url,label))).join('')}</div>
${content}
</main>
${footer}
</body></html>`
}

function detail(s,others){
  const resources=[[s.demo,'cube','在线体验'],[s.download,'folder','下载工程'],[s.video,'play','演示视频'],
    [s.gallery,'photo','项目图集'],[s.htmlFile,'folder','HTML 文件'],[s.source,'code',s.source.startsWith('https://github.com/')?'GitHub 仓库':'原项目']].filter(([url])=>url)
  const photos=s.photos.length?s.photos:[['skyline','暂无预览 · SceneAtlas 默认封面']]
  const [hero,caption]=photos[0]
  const license=s.licenseLink||s.source
  const group=groupKey(s)
  return `<article class="record">
    <div class="photobook">
      <a class="focus-photo" href="${photo(hero)}" target="_blank" rel="noopener"><img src="${photo(hero)}" alt="${esc(caption)}" fetchpriority="high"><i>${icon('expand')}</i></a>
      <p id="photo-name">${esc(caption)}</p>
      ${photos.length>1?`<div class="slides">${photos.map(([img,text],i)=>`<a href="${photo(img)}" aria-current="${i===0}"><img src="${photo(img)}" alt="${esc(text)}"></a>`).join('')}</div>`:''}
    </div>
    <div class="record-info">
      <div class="eyebrow">${icon('pin')}${esc([s.country,s.location].filter(Boolean).join(' · '))}</div>
      <h1>${esc(s.name)}</h1>
      <div class="author-line">${icon('person')}${esc(s.author)}<span class="tag">${esc(s.category)}</span></div>
      <p>${esc(s.description)}</p>
      <div class="format">${icon('cube')}${esc(s.specs||s.platform)}</div>
      <div class="linkbar">${resources.map(([url,symbol,text],i)=>`<a class="${i?'secondary':'primary'}" data-project="${s.id}" data-action="${symbol}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(symbol)}${text}</a>`).join('')}</div>
      <div class="utils"><a href="${base}#scene/${s.id}">${icon('bookmark')}在图鉴中收藏</a><button hidden id="share">${icon('link')}复制链接</button></div>
    </div>
  </article>
  <div class="notes">
    <section><h2>如何打开场景</h2><p>${esc(s.instructions||'请访问原项目，按照作者提供的环境要求与说明打开场景。')}</p></section>
    <section><h2>来源与许可</h2><p>${external(s.source,s.author)} · ${external(license,s.license||'查看许可')}。${esc(s.credit||'')}
    ${s.previewSource?external(s.previewSource,'预览图来源'):''}
    ${s.credit?.includes('OpenStreetMap')?external('https://www.openstreetmap.org/copyright','地图署名'):''}
    ${external('https://github.com/'+repo+'/blob/main/assets/readme/credits.txt','图片处理与署名')}</p></section>
  </div>
  <div class="related-head"><h2>更多${s.category}场景</h2>${link(topicPath(group),'查看全部 →')}</div>
  ${tiles(others)}`
}

function guide(items) {
  const byId=new Map(items.map(s=>[s.id,s]))
  function ref(id){
    const s=byId.get(id)
    return s?link(scenePath(s),s.name):''
  }
  const groups=[
    ['哪些 3D 模型可以下载到 Blender 编辑？',
      '优先找明确标有 .blend、Blender 版本和下载入口的项目。'+ref('dut')+' 提供整座校园的可编辑工程和预设机位。'+ref('neu')+' 附带灯光与机位脚本。想研究古建筑，可以查看 '+ref('ming')+' 的工程包。'],
    ['哪些三维地图能直接在浏览器里漫游？',
      '想沿江看城市，可以打开 '+ref('wuhan')+'。想对比街道级视角与俯瞰视角，可以试试 '+ref('toronto')+'。带有 WebGPU 标识的演示通常需要较新的浏览器并开启硬件加速，设备不支持时可先看项目图集。'],
    ['如何选择有真实地形数据的场景？',
      ref('helan')+' 使用 SRTM 30 米高程数据，并对山体高度做了夸张处理。'+ref('rogaland')+' 使用 10 米高程网格。做地理分析前，需要向项目方核对原始分辨率、坐标系和垂直比例。'],
    ['如何判断模型能否用于商业项目？',
      '分别核对代码、模型、贴图和地图数据的许可。代码采用 MIT 许可，并不意味着场景中的全部素材也采用 MIT 许可。查看每个场景的「来源与许可」，对于权利不明确的部分，请先联系原作者。']
  ]
  return `<article class="guide"><h1>如何查找、下载和使用大型 3D 场景模型</h1>
    <p>图鉴目前收录 ${items.length} 个场景，其中 ${items.filter(s=>s.download).length} 个提供工程下载入口，${items.filter(s=>s.demo).length} 个提供在线体验。一个项目可以同时提供两种方式。</p>
    ${groups.map(([q,a])=>`<section><h2>${q}</h2><p>${a}</p></section>`).join('')}
    <h2>工程下载入口</h2>
    <ul>${items.filter(s=>s.download).map(s=>`<li>${link(scenePath(s),s.name)}<small>${esc(s.specs||s.platform)}</small></li>`).join('')}</ul>
    <p>下载 SceneAtlas 的 ${external('https://github.com/'+repo+'/blob/main/index.html','离线图鉴')} 可以在断网时浏览项目资料和图集。模型工程仍由各原项目托管。</p>
    </article>`
}

export function buildWeb(scenes,settings){
  const config=checkSettings(settings)
  const pages=[]
  function output(name,content){
    const path='dist/'+name
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,content)
  }
  function asset(name,content){
    const hash=createHash('sha256').update(content).digest('hex').slice(0,12)
    const file=name.replace('.', '-'+hash+'.')
    output(file,content)
    return file
  }
  const style=asset('style.css',read('public/style.css')+'\n'+read('public/pages.css'))
  const js=asset('catalog.js',`(()=>{\n'use strict';\nconst scenes=${safeJSON(scenes)}\n${application()}\n})()`)
  for(const file of ['mark.svg','contours.svg','pages.js'])copyFileSync('public/'+file,'dist/'+file)
  if(config.ga4MeasurementId)copyFileSync('public/analytics.js','dist/analytics.js')
  mkdirSync('dist/images',{recursive:true})
  const keys=new Set(['skyline',...scenes.flatMap(s=>s.photos.map(([key])=>key))])
  for(const key of keys)copyFileSync('public/images/'+key+'.webp','dist/images/'+key+'.webp')
  const sorted=selectScenes(scenes)
  const home={path:'',config,items:sorted,image:'images/skyline.webp',
    title:'SceneAtlas 大型 3D 场景图鉴｜校园模型、城市地图、自然地形与古迹复原',
    description:`浏览 ${new Set(scenes.map(s=>s.country)).size} 个国家和地区的 ${scenes.length} 个 3D 地图与场景模型。查找 Blender 工程、Three.js 在线演示、预览图、原项目下载入口与许可说明。`}
  pages.push(home)
  const homepage=read('public/index.html')
    .replace(/<title>[^]*?<meta name="description"[^>]+>/,()=>metadata(home))
    .replace('href="style.css"',`href="${style}"`)
    .replace('<script type="module" src="app.js"></script>',`<script defer src="${js}"></script>`)
    .replace('点击卡片查看原项目','点击卡片查看场景详情')
    .replace('<!-- catalog -->',()=>sorted.map((s,i)=>card(s,i,{urlFor:photo,permalink:base+scenePath(s)})).join('\n'))
    .replace(/<footer>.*?<\/footer>/,()=>footer)
  output('index.html',homepage)
  function writePage(info,body){
    pages.push(info)
    output(info.path+'index.html',layout({...info,config},body,style))
  }
  for(const [key,category] of Object.entries(sections)){
    const [title,summary]=topics[key],path=topicPath(key)
    const items=sorted.filter(s=>s.category===category)
    if(!items.length)continue
    const description=`收录 ${items.length} 个${category}场景。${summary}`
    writePage({path,title:title+'｜SceneAtlas',description,items,image:cover(items[0]),crumbs:[[title,path]]},
      `<section class="category-intro"><div><h1>${title}</h1><p>${description}</p></div>
      <a href="${base}#category/${key}" class="primary">${icon('search')}筛选场景</a></section>${tiles(items)}`)
    for(const s of items){
      const scene=scenePath(s)
      const details=[s.platform+' 3D 模型',s.download?'工程下载':'',s.demo?'在线体验':''].filter(Boolean).join('与')
      const related=items.filter(x=>x.id!==s.id).slice(0,3)
      writePage({path:scene,scene:s,title:s.name+'｜'+details+' · SceneAtlas',
        description:Array.from(`${s.name}，${s.category}场景，作者 ${s.author}。${s.description}`).slice(0,150).join(''),
        image:cover(s),crumbs:[[title,path],[s.name,scene]]},detail(s,related))
    }
  }
  writePage({path:'guide/',title:'哪里可以下载大型 3D 场景模型？Blender 工程与在线地图指南｜SceneAtlas',
    description:'按使用方式选择可编辑的校园模型、在线城市漫游和山地高程模型，了解工程下载、硬件要求和素材许可。',
    image:'images/skyline.webp',crumbs:[['模型选择指南','guide/']]},guide(sorted))
  output('sitemap.xml',sitemap(pages))
  output('llms.txt',directory(sorted))
  output('.nojekyll','')
  // Each Pages release replaces the entire branch tree, including the custom domain.
  output('CNAME',new URL(site).hostname+'\n')
  const key=read('config/indexnow-key.txt').trim()
  if(!/^[a-zA-Z0-9-]{8,128}$/.test(key))throw Error('Invalid IndexNow key')
  output(key+'.txt',key)
  console.log('可索引网页共',pages.length,'个')
}
