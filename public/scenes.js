export function selectScenes(scenes,{query='',region='',filter='全部',savedOnly=false,saved=new Set(),sort=0}={}){
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const chosen=scenes.filter(s=>{
    if(savedOnly && !saved.has(s.id))return false
    if(filter!=='全部' && s.category!==filter)return false
    if(region==='world' && (!s.country || s.country==='中国'))return false
    if(region && region!=='world' && s.country!==region)return false
    const haystack=[s.name,s.country,s.category,s.alias,s.location,s.platform,s.author,s.source,s.specs,s.description].join(' ').toLowerCase()
    return terms.every(t=>haystack.includes(t))
  })
  if(sort===2)return chosen.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))
  if(sort===1)return chosen.sort((a,b)=>scenes.indexOf(b)-scenes.indexOf(a))
  return chosen.sort((a,b)=>a.rank-b.rank)
}
