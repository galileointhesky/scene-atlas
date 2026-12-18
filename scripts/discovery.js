import {esc} from '../public/card.js'
import {site,sections} from '../public/submission.js'
import {safeJSON} from './catalog.js'

export const base = new URL(site).pathname
export const scenePath = s => 'scenes/'+s.id+'/'
export const topicPath = key => 'categories/'+key+'/'
export const groupKey = s => Object.keys(sections).find(key=>sections[key]===s.category)
export const cover = s => 'images/'+(s.photos[0]?.[0]||'skyline')+'.webp'
export const topics = {
  campus:['校园 3D 模型','查找大学校园的 Blender 工程、楼宇模型和网页漫游，比较项目使用的地图和地形数据。'],
  cities:['城市 3D 地图与数字沙盘','从街道到城市天际线，比较在线漫游、可下载的沙盘工程和需要本地构建的城市模型。'],
  nature:['自然地形与山脉 3D 模型','从卫星影像、高程数据到 WebGL 地形渲染，查看山脉、峡湾与冰川的三维地图。'],
  heritage:['历史古迹与古城 3D 复原','浏览古代城市、历史建筑和遗址的复原模型，查看项目的历史背景、推测范围和使用许可。']
}
export function checkSettings(config){
  const ga=config.ga4MeasurementId
  if(typeof ga!=='string'||ga&&!/^G-[A-Z0-9]{5,24}$/.test(ga))throw Error('GA4 请只填写 G- 开头的衡量 ID')
  for(const field of ['googleSiteVerification','bingSiteVerification','baiduSiteVerification']){
    if(typeof config[field]!=='string'||!/^[a-zA-Z0-9_.=-]{0,200}$/.test(config[field]))
      throw Error(field+' 请只填写 HTML 标签的 content 属性值')
  }
  return config
}

export function metadata({path,title,description,image,items,scene,crumbs=[],config}){
  const canonical=site+path
  const website={'@type':'WebSite','@id':site+'#website',url:site,name:'SceneAtlas',inLanguage:'zh-CN'}
  const page={'@type':items?'CollectionPage':'WebPage','@id':canonical+'#page',url:canonical,
    name:title,description,inLanguage:'zh-CN',isPartOf:{'@id':website['@id']},image:site+image}
  if(items)page.mainEntity={'@type':'ItemList',numberOfItems:items.length,
    itemListElement:items.map((s,i)=>({'@type':'ListItem',position:i+1,name:s.name,url:site+scenePath(s)}))}
  if(scene){
    page.mainEntity={'@type':'CreativeWork',name:scene.name,description:scene.description,
      url:scene.source,image:site+image,creator:{'@type':'Thing',name:scene.author},
      genre:scene.category,spatialCoverage:{'@type':'Place',name:[scene.country,scene.location].filter(Boolean).join(' · ')}}
    if(scene.licenseLink)page.mainEntity.license=scene.licenseLink
    page.citation=scene.source
  }
  if(crumbs.length)page.breadcrumb={'@type':'BreadcrumbList',itemListElement:[['场景图鉴',''],...crumbs].map(([name,href],i)=>({
    '@type':'ListItem',position:i+1,name,item:site+href}))}
  const verify=path?'':[['google-site-verification',config.googleSiteVerification],['msvalidate.01',config.bingSiteVerification],
      ['baidu-site-verification',config.baiduSiteVerification]].filter(([,v])=>v)
    .map(([key,v])=>`<meta name="${key}" content="${esc(v)}">`).join('\n')
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${canonical}">
<meta property="og:site_name" content="SceneAtlas">
<meta property="og:locale" content="zh_CN">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${site+image}">
<meta property="og:image:alt" content="${esc(scene?.photos[0]?.[1]||title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${site+image}">
<link rel="sitemap" type="application/xml" href="${site}sitemap.xml">
${verify}
<script type="application/ld+json">${safeJSON({'@context':'https://schema.org','@graph':[website,page]})}</script>
${config.ga4MeasurementId?`<script defer src="${base}analytics.js" data-measurement="${config.ga4MeasurementId}"></script>`:''}`
}

export function sitemap(pages) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(({path,scene})=>`  <url><loc>${esc(site+path)}</loc>${(scene?.photos||[]).map(([k])=>
    '<image:image><image:loc>'+esc(site+'images/'+k+'.webp')+'</image:loc></image:image>').join('')}</url>`).join('\n')}
</urlset>\n`
}

export function directory(items) {
  const clean=value=>String(value).replace(/[\u0000-\u001f]/g,' ').replace(/[\\<>[\]`!*()]/g,c=>'\\'+c)
  return `# SceneAtlas · 大型 3D 地图与场景模型图鉴

> 中文目录，收录 ${items.length} 个三维场景。各场景页列出预览图、原作者、项目来源和可用的演示或下载方式。模型文件及其授权以原项目为准。

## 浏览入口

- [SceneAtlas 首页](${site})
- [模型选择与下载指南](${site}guide/)

${Object.entries(sections).map(([key,label])=>`## ${topics[key][0]}

- [${label}场景目录](${site+topicPath(key)})
${items.filter(s=>s.category===label).map(s=>`- [${clean(s.name)}](${site+scenePath(s)}) — ${clean(s.country)}，${clean(s.platform)}，作者 ${clean(s.author)}${s.demo?'，有在线演示':''}${s.download?'，有工程下载入口':''}`).join('\n')}`).join('\n\n')}\n`
}
