export const repo = 'galileointhesky/scene-atlas'
export const site = 'https://galileointhesky.github.io/scene-atlas/'
export const issues = 'https://github.com/'+repo+'/issues'
export const sections = {campus:'校园', cities:'城市', nature:'自然', heritage:'古迹'}
export const fields = {
  name:['场景名称',52], source:['项目链接',500], category:['场景分类',8],
  country:['国家或地区',30], location:['所在地点',42], author:['作者或团队',64],
  platform:['软件或格式',32], license:['许可协议',70], description:['场景简介',500],
  demo:['在线演示',500], download:['工程下载',500], cover:['封面图片',500]
}
export function projectKey(source) {
  const u=new URL(source)
  const path=u.pathname.replace(/\/+$/,'')
  if(u.hostname==='github.com') return u.host+path.toLowerCase().replace(/\.git$/,'')
  return u.host+path+u.search
}
export function httpsUrl(text) {
  if(!/^https:\/\/[^\s\\<>"`]+$/i.test(text)) throw Error('请使用完整的 HTTPS 链接')
  const u=new URL(text)
  if(u.username || u.password || u.port || !u.hostname.includes('.') ||
     /(^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|\.local$|\.localhost$)/i.test(u.hostname))
    throw Error('请填写公开链接，不要包含账号或密码')
  return u.href
}
export function normalizeSubmission(input,existing) {
  const out={}
  for(const [key,[label,max]] of Object.entries(fields)){
    const value=(input[key]||'').trim()
    if(!value && !['demo','download','cover'].includes(key)) throw Error('请填写'+label)
    if(value.length>max || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)) throw Error(label+'超长或包含换行等无效字符')
    out[key]=value
  }
  if(!Object.values(sections).includes(out.category))throw Error('请选择正确的场景分类')
  for(const key of ['source','demo','download','cover'])if(out[key])out[key]=httpsUrl(out[key])
  if(out.cover && !/^https:\/\/(?:github\.com\/user-attachments\/assets\/[a-f0-9-]{36}|raw\.githubusercontent\.com\/[\w.-]+\/[\w.-]+\/[^\s?#]+|user-images\.githubusercontent\.com\/[\w./-]+)$/i.test(out.cover))
    throw Error('封面仅支持 GitHub 上传图片或 raw.githubusercontent.com 图片，也可以留空')
  if(existing.some(s=>projectKey(s.source)===projectKey(out.source)))throw Error('这个项目地址已收录，请先搜索现有场景。')
  return out
}
export function issueBody(data){
  return Object.entries(fields).map(([key,[name]])=>'### '+name+'\n\n'+(data[key]||'_No response_')).join('\n\n')
}
export function issueDraft(data) {
  const url=new URL(issues+'/new')
  url.searchParams.set('title','[场景投稿] '+data.name)
  url.searchParams.set('body',issueBody(data))
  return url.href
}
