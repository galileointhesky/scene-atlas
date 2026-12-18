const $ = (selector, parent=document)=>parent.querySelector(selector)
const $$ = (selector, parent=document)=>[...parent.querySelectorAll(selector)]
const store = (key,value)=>{try {localStorage.setItem('atlas:'+key,value)}catch{}}
const read = key=>{try {return localStorage.getItem('atlas:'+key)}catch{return null}}
const saved = new Set((read('saved')||'').split(',').filter(Boolean))
const modal = $('#overlay'), input = $('#query'), results = $('#results'), empty = $('#empty')
const sorts=['推荐排序','最新收录','名称排序']
const categories={'全部':'all','校园':'school','城市':'city','自然':'mountain','古迹':'temple','其他':'layers'}
let region='', filter='全部', sort=0, layout=read('view')==='list'?'list':'grid', savedOnly=false
let toastTimer, slide=0, active, lastOpener=null, sourceHash='#home'
const all=()=>scenes
const countryNames=()=>[...new Set(all().map(s=>s.country).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'))
// Some file viewers disallow writing history. Keep their navigation in memory.
let localHash=null
function setPath(hash, push=false){
  try {
    if(push)history.pushState({fromAtlas:true,atlasModal:true},'',hash)
    else history.replaceState(null,'',hash)
    localHash=null
  } catch {localHash=hash}
}
function regionHash(value){
  if(!value&&!savedOnly&&filter!=='全部')return '#category/'+Object.keys(sections).find(k=>sections[k]===filter)
  const page=savedOnly?'saved':'home'
  if(!value)return '#'+page
  return '#'+(savedOnly?'saved/':'')+(value==='world'?'world':'country/'+encodeURIComponent(value))
}
function updateRegions(){
  const select=$('#region')
  const countries=countryNames()
  const key=JSON.stringify(countries)
  if(select.dataset.options!==key){
    select.dataset.options=key
    select.innerHTML='<option value="">全部地区</option><option value="world">海外场景</option><optgroup label="按国家或地区选择">'+
      countries.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'</optgroup>'
  }
  select.value=region
  $('#region-name').textContent=region==='world'?'海外场景':region||'全部地区'
  $('.region-control').classList.toggle('selected',!!region)
}
function switchRegion(value){
  region=value
  sourceHash=regionHash(region)
  setPath(sourceHash)
  render()
}
$('#region').onchange=e=>switchRegion(e.target.value)
const offline=location.protocol==='file:'
const hosted=!window.atlasImages
const urlFor=name=>hosted ? 'images/'+name+'.webp' : window.atlasImages[name]||window.atlasImages.skyline
const homeTitle=document.title
const link=(href,text)=>'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+text+'</a>'

function toast(message) {
  clearTimeout(toastTimer)
  ;(modal.open?modal:document.body).append($('#toast'))
  $('#toast').textContent=message
  $('#toast').classList.add('shown')
  toastTimer=setTimeout(()=>$('#toast').classList.remove('shown'),2450)
}

function updateTheme(){
  const dark=document.documentElement.dataset.theme==='dark'
  const label=dark?'切换浅色模式':'切换深色模式'
  $('#theme').innerHTML=icon(dark?'sun':'moon')
  $('#theme').title=label
  $('#theme').setAttribute('aria-label',label)
}
$$('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
updateTheme()
$('#theme').onclick=()=>{
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=theme
  store('theme',theme)
  updateTheme()
}

function changeSaved(scene){
  if(saved.has(scene.id)) saved.delete(scene.id)
  else saved.add(scene.id)
  store('saved',[...saved].join(','))
  render()
  if(modal.open) modalSaveButton()
  toast(saved.has(scene.id)?'已加入我的收藏':'已取消收藏')
}

function render(){
  const collection=selectScenes(scenes,{query:input.value,region,filter,savedOnly,saved,sort})
  updateRegions()
  $('#summary').textContent='共 '+collection.length+' 个场景'
  $('#erase').hidden=!input.value
  $('kbd').hidden=!!input.value
  const types=Object.keys(categories).filter(k=>k!=='其他'||all().some(x=>x.category==='其他'))
  $('#categories').innerHTML=types.map(k=>`<button data-type="${k}" aria-pressed="${k===filter}">${icon(categories[k])}${k==='全部'?'全部场景':k}</button>`).join('')
  $('#sort-button span').textContent=sorts[sort]
  $('#sort-items').innerHTML=sorts.map((key,i)=>`<button aria-pressed="${i===sort}" data-sort="${i}">${key}${i===sort?icon('check'):''}</button>`).join('')
  results.className=layout
  $$('.views button').forEach(b=>b.setAttribute('aria-pressed',b.id===layout))
  const markup=collection.map((s,i)=>card(s,i,{urlFor,saved,permalink:hosted?'scenes/'+s.id+'/':null})).join('')
  results.innerHTML=markup
  document.documentElement.classList.remove('static-catalog')
  empty.hidden=collection.length>0
  if(empty.hidden) return
  const noFav=savedOnly&&!all().some(s=>saved.has(s.id))
  empty.innerHTML=noFav
    ? icon('bookmark')+'<h2>还没有收藏的场景</h2><p>点击场景封面上的书签，就能在这里找到它。</p><button class="secondary">探索场景</button>'
    : icon('search')+'<h2>没有找到匹配的场景</h2><p>试试别的地点、项目名或场景类型。</p><button class="secondary">清除筛选</button>'
  $('button',empty).onclick=()=>{if(noFav) openRoute('#home');else {reset();switchRegion('')}}
}
function reset(){
  input.value=''
  filter='全部'
  render()
}
input.oninput=render
$('#search').onsubmit=e=>{
  e.preventDefault()
  if(input.value.trim()) $('.toolbar').scrollIntoView({block:'start'})
}
$('#erase').onclick=()=>{input.value='';input.focus();render()}
$('#categories').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  filter=b.dataset.type
  sourceHash=regionHash(region)
  setPath(sourceHash)
  render()
  $('#categories [aria-pressed=true]').focus({preventScroll:true})
}
$('.views').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  layout=b.id
  store('view',layout)
  render()
}
function showSort(state){
  $('#sort-items').hidden=!state
  $('#sort-button').setAttribute('aria-expanded',state)
}
$('#sort-button').onclick=()=>showSort($('#sort-items').hidden)
$('#sort-items').onclick=e=>{
  const b=e.target.closest('button')
  if(b){
    sort=Number(b.dataset.sort)
    render()
    showSort(false)
    $('#sort-button').focus()
  }
}
document.addEventListener('click',e=>{
  if(!e.target.closest('#sort'))showSort(false)
})
document.addEventListener('keydown',e=>{
  if(!modal.open && e.key==='/' && e.target!==input && !e.ctrlKey && !e.metaKey){
    e.preventDefault()
    input.focus()
  }
  if(e.key==='Escape'){
    if(modal.open && modal.classList.contains('wide')){e.preventDefault();expandPhoto()}
    else if(!modal.open){showSort(false);input.blur()}
  }
  if(modal.open && active && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    move(e.key==='ArrowLeft'?-1:1)
  }
})
results.onclick=e=>{
  const b=e.target.closest('button')
  if(b){
    const id=b.closest('.card').dataset.id
    changeSaved(all().find(s=>s.id===id))
    $('[data-id="'+id+'"] button',results)?.focus({preventScroll:true})
  }
}
document.addEventListener('error',event=>{
  const image=event.target
  if(image instanceof HTMLImageElement && image.src.startsWith('https://') && !image.src.endsWith('/images/skyline.webp')){
    image.src=urlFor('skyline')
    image.alt='预览图不可用，显示默认封面'
    if(image.id==='current-photo')$('#caption').textContent=image.alt
  }
},true)

const closeButton='<button class="circle close" aria-label="关闭" title="关闭">'+icon('x')+'</button>'
function openDialog(className,inner){
  active=null
  if(!modal.open) lastOpener=document.activeElement
  modal.className=className
  document.body.append($('#toast'))
  modal.innerHTML=closeButton+inner
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  $('.close',modal).onclick=closeDialog
}
function closeDialog(){
  if(localHash===null && history.state?.atlasModal)history.back()
  else {
    setPath(sourceHash)
    route()
  }
}
modal.oncancel=e=>{e.preventDefault();closeDialog()}
modal.onclick=e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()
}
function modalSaveButton(){
  const b=$('#save-detail')
  if(!active||!b)return
  b.setAttribute('aria-pressed',saved.has(active.id))
  b.title=saved.has(active.id)?'取消收藏':'收藏场景'
  b.setAttribute('aria-label',b.title)
}
function credits(s){
  if(!s.license)return ''
  const license=s.license==='CC BY 4.0'?link('https://creativecommons.org/licenses/by/4.0/deed.zh-hans',s.license):link(s.licenseLink||s.source,esc(s.license))
  return `<details><summary>来源与许可 · ${esc(s.license)}</summary><p>${link(s.source,esc(s.name))} · ${esc(s.author)} · ${license}。 ${esc(s.credit)} ${s.previewSource?'封面截图来自 '+link(s.previewSource,'Awesome Slop Cities')+'。':''}本站将项目预览图转为 WebP，并在封面处缩放裁切、调整显示对比度。${s.licenseLink?link(s.licenseLink,' 原项目署名说明'):''}</p>
  ${s.credit.includes('OpenStreetMap')?'<p>'+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')+' · '+link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')+'</p>':''}
  ${s.id==='dut'?'<p>'+link('https://registry.opendata.aws/terrain-tiles/','Mapzen Terrain Tiles')+' · '+link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md','地形数据署名')+'</p>':''}</details>`
}
function showDetail(s){
  const photos=s.photos.length?s.photos:[['skyline','暂无预览 · SceneAtlas 默认封面']]
  const resources=[
    [hosted?'scenes/'+s.id+'/':null,'link','场景专页'],
    [s.download,'folder','下载工程'],[s.demo,'cube','在线体验'],[s.video,'play','观看视频'],
    [s.gallery,'photo','在线图集'],[s.htmlFile,'folder','HTML 文件'],[s.source,'code',s.source.startsWith('https://github.com/')?'GitHub 仓库':'项目主页']
  ].filter(r=>r[0])
  openDialog('detail',`
    <figure>
      <img id="current-photo" referrerpolicy="no-referrer" alt="">
      ${photos.length>1?'<button class="circle prev" aria-label="上一张">'+icon('prev')+'</button><button class="circle next" aria-label="下一张">'+icon('next')+'</button>':''}
      <figcaption><span id="caption"></span><span id="progress"></span><button class="iconbutton" id="expand" aria-label="放大图片">${icon('expand')}</button></figcaption>
    </figure>
    <div class="detail-text">
      <div class="line"><h2 id="dialog-title">${esc(s.name)}</h2>
        <div class="details-actions"><button class="iconbutton" id="save-detail">${icon('bookmark')}</button>
        <button class="iconbutton" id="copy" title="复制链接" aria-label="复制链接">${icon('link')}</button></div>
      </div>
      <div class="byline">${esc([s.category,s.location,s.author].join('　/　'))}</div>
      <p>${esc(s.description)}</p>
      <p class="specs">${icon('cube')}${esc(s.specs||s.platform)}</p>
      <div class="linkbar">${resources.map(([url,i,txt],idx)=>`<a class="${idx?'secondary':'primary'}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(i)}${txt}</a>`).join('')}</div>
      ${s.instructions?'<p class="tip">'+esc(s.instructions)+'</p>':''}
      ${credits(s)}
    </div>`)
  active={...s,photos}
  window.atlasEvent?.('scene_open',{scene_id:s.id})
  slide=0
  modalSaveButton()
  move(0)
  if(photos.length>1){
    $('.prev').onclick=()=>move(-1)
    $('.next').onclick=()=>move(1)
  }
  $('#expand').onclick=expandPhoto
  $('#current-photo').onclick=expandPhoto

  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(site+'scenes/'+s.id+'/');toast('场景链接已复制')}
    catch {
      const field=document.createElement('input')
      field.readOnly=true
      field.value=site+'scenes/'+s.id+'/'
      field.className='copy-field'
      $('.line').after(field)
      field.select()
    }
  }
  $('#save-detail').onclick=()=>changeSaved(s)
}

function move(by){
  const n=active.photos.length
  slide=(slide+n+by)%n
  const [name,label]=active.photos[slide]
  $('#current-photo').src=urlFor(name)
  $('#current-photo').alt=label
  $('#caption').textContent=label
  $('#progress').textContent=n>1?(slide+1)+' / '+n:''
}
function expandPhoto(){
  const wide=modal.classList.toggle('wide')
  $('#expand').setAttribute('aria-label',wide?'还原图片':'放大图片')
  modal.scrollTop=0
}
function showAbout(){
  openDialog('plain',`<h2 id="dialog-title">关于 SceneAtlas · V4</h2>
    <p>SceneAtlas 是一座大型 3D 地图与场景模型图鉴。这里收集可以查看的完整环境，从一座校园、一段江岸，到整座古城和山脉。</p>
    <h3>如何使用</h3>
    <p>选择「海外场景」或具体国家，再搜索地点、作者或建模工具，点击卡片查看原项目图片、使用说明与资源链接。书签会保存在当前浏览器的「我的收藏」中。</p>
    <h3>如何收录</h3>
    <p>在「收录场景」中填写项目信息，前往 GitHub 确认发布公开投稿。仓库所有者审核通过后，图鉴和离线版会自动更新。请只提交有权展示的封面。</p>
    <h3>项目与图片署名</h3>
    <p>收录方式参考 ${link('https://github.com/fengyiqicoder/awesome-fable-5.2','Awesome Fable 5.2')}。首页城市沙盘为 AI 生成的示意插画。预置场景图片来自对应项目或详情中注明的场景清单，转码及显示裁切情况见详情页「来源与许可」。使用模型前请查看原作者的授权范围。${link('https://github.com/'+repo+'/blob/main/assets/readme/credits.txt',' 项目署名与许可原文')}</p>`)
}

function route(){
  const hash=localHash??location.hash
  const id=hash.startsWith('#scene/')?hash.slice(7):null
  const scene=all().find(s=>s.id===id)
  if(id||hash==='#about'||hash==='#add'){
    if(scene){showDetail(scene);document.title=scene.name+' · SceneAtlas'}
    else if(id)openDialog('plain','<h2 id="dialog-title">没有找到这个场景</h2><p>该场景可能已被移除，请返回场景库查看其他模型。</p>')
    else if(hash==='#about')showAbout()
    else if(hash==='#add')showForm()
    return
  }
  if(modal.open) {
    modal.close()
    document.body.append($('#toast'))
    lastOpener?.focus({preventScroll:true})
    active=null
  }
  const nextSaved=hash==='#saved'||hash.startsWith('#saved/')
  const destination=hash.replace(/^#(?:saved\/)?/,'')
  let newRegion=destination==='world'?'world':''
  if(destination.startsWith('country/')){
    try {newRegion=decodeURIComponent(destination.slice(8))} catch {newRegion=''}
  }
  const section=destination.startsWith('category/')?sections[destination.slice(9)]:null
  const nextFilter=typeof section==='string'?section:(modal.open&&hash===sourceHash?filter:'全部')
  const filterChanged=filter!==nextFilter
  filter=nextFilter
  const change=nextSaved!==savedOnly
  const regionChanged=region!==newRegion
  savedOnly=nextSaved
  region=newRegion
  sourceHash=regionHash(region)
  document.title=savedOnly?'我的收藏 · SceneAtlas':homeTitle
  $('#page-title').innerHTML=savedOnly?'我的收藏':'探索大型 <span>3D</span> 场景'
  $('#subtitle').textContent=savedOnly?'保存在当前浏览器中的 3D 场景与地图模型':'收集与分享来自世界各地的高质量 3D 地图与场景模型'
  $('#home').classList.toggle('current',!savedOnly)
  $('#favorites').classList.toggle('current',savedOnly)
  if(change||filterChanged)input.value=''
  if(change||filterChanged||regionChanged)render()
  if(change)window.scrollTo(0,0)
}
function openRoute(hash){
  setPath(hash,true)
  route()
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return
  const tile=a.closest('#results .card')
  if(tile&&hosted){
    e.preventDefault()
    openRoute('#scene/'+tile.dataset.id)
    return
  }
  if(!a.getAttribute('href')?.startsWith('#'))return
  e.preventDefault()
  if(a.hash==='#home'||a.hash==='#saved'){reset();window.scrollTo(0,0)}
  openRoute(a.hash)
})
$('#create').onclick=()=>openRoute('#add')
window.addEventListener('popstate',()=>{localHash=null;route()})
