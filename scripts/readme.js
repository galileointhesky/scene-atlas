import {esc} from '../public/card.js'
import {sections,site,issues} from '../public/submission.js'

const imagePath='assets/readme/'
export function groups(scenes){
  return Object.entries(sections).map(([key,label])=>{
    const entries=scenes.filter(s=>s.category===label)
    // Show new approvals first. Full counts and the website always use the uncut list.
    const visible=entries.sort((a,b)=>a.galleryRank-b.galleryRank).slice(0,6)
    return {key,label,total:entries.length,visible}
  })
}
function sceneCard(s) {
  const alt=[s.name,s.location,s.platform,s.author].join(' · ')
  return `  <a href="${site}scenes/${s.id}/" title="${esc(s.description)}"><img src="${imagePath}${s.id}.webp" width="266" alt="${esc(alt)}"></a>`
}
export function gallery(scenes){
  const list=groups(scenes)
  const countries=new Set(scenes.map(s=>s.country)).size
  const nav=list.map(({label,key,total})=>`<a href="#${label}"><picture><source media="(max-width: 700px)" srcset="${imagePath}mobile-${key}.png"><img width="19%" src="${imagePath}nav-${key}.png" alt="${label} · ${total} 个场景"></picture></a>`).join('')
  const rows=list.map(({key,label,total,visible})=>`## ${label}

<p align="center">
${visible.map(sceneCard).join('\n')}
</p>

<p align="center"><a href="${site}categories/${key}/">查看全部 ${total} 个${label}场景 →</a></p>`)
  return `<p align="center"><strong>${countries} 个国家和地区 · ${scenes.length} 个场景</strong>　每类精选最多 6 个，点击卡片查看图集和项目来源。</p>

<p align="center">
${nav}
</p>

${rows.join('\n\n')}`
}
export function readme(text,scenes){
  const open='<!-- gallery:start -->',close='<!-- gallery:end -->'
  const before=text.indexOf(open),after=text.indexOf(close)
  if(before<0||after<=before)throw Error('README 缺少画廊标记')
  return text.slice(0,before+open.length)+'\n'+gallery(scenes)+'\n'+text.slice(after)
}
export function sources(scenes){
  // Use plain text for community-supplied values.
  return scenes.map(s=>[s.name+' · '+s.author,s.source,s.license,s.licenseLink,
    s.credit,s.previewSource,s.coverSource,s.issue?issues+'/'+s.issue:''].filter(Boolean).join('\n')).join('\n\n')+'\n'
}
