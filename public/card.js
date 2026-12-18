import {icon} from './icons.js'

export const esc = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')

export function card(scene, index, {urlFor, saved, permalink}){
  const {name,location,platform,author,id,category,photos}=scene
  const isSaved=saved?.has(id) || false
  const href=permalink || (saved ? "#scene/"+id : scene.source)
  const file=photos.length?urlFor(photos[0][0]):urlFor('skyline')
  return `<article class="card" data-id="${esc(id)}" data-country="${esc(scene.country)}">
    <div class="card-cover">
      <img width="800" height="450" referrerpolicy="no-referrer" src="${esc(file)}" alt="${photos.length?esc(photos[0][1]):'SceneAtlas 默认封面'}" ${index>=6?'loading="lazy"':''}>
      <span class="platform">${icon('cube')}${esc(platform)}</span>
    </div>
    <div class="info">
      <div class="item-head"><h2><a href="${esc(href)}">${esc(name)}</a></h2><span class="tag">${esc(category)}</span></div>
      <div class="item-data">
        <span>${icon('pin')}<b>${esc(location)}</b></span>
        <i class="pipe"></i>
        <span title="${esc(author)}">${icon('person')}<b>${esc(author)}</b></span>
      </div>
      ${scene.description?'<p class="snippet">'+esc(scene.description)+'</p>':''}
    </div>
    ${saved ? `<button class="circle save" title="${isSaved?'取消收藏':'收藏场景'}" aria-label="${isSaved?'取消收藏':'收藏'}${esc(name)}" aria-pressed="${isSaved}">${icon('bookmark')}</button>` : ''}
  </article>`
}
