import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import {fields, normalizeSubmission, repo} from '../public/submission.js'

export function parseIssue(text) {
  if(!text || text.length>15000)throw Error('投稿内容为空或过长')
  const keys=new Map(Object.entries(fields).map(([key,[name]])=>[name,key]))
  const parts=text.replaceAll('\r','').split(/^### +([^\n]+)\n/gm)
  if(parts.shift().trim())throw Error('请使用场景投稿模板')
  const data={}
  while(parts.length){
    const name=parts.shift().trim(), key=keys.get(name)
    if(!key || Object.hasOwn(data,key))throw Error('未知或重复的投稿字段')
    let value=parts.shift().trim()
    if(/^_No response_$/i.test(value))value=''
    if(key==='cover'){
      value=value.replace(/^_No response_\s*/i,'')
      const img=value.match(/^!\[[^\]]*\]\((https:\/\/[^\s)]+)\)$/) ||
        value.match(/^<img\s+[^>]*?\bsrc="(https:\/\/[^"\s]+)"[^>]*>$/i)
      if(img)value=img[1]
    }
    if(key==='description')value=value.replace(/\s+/g,' ')
    data[key]=value
  }
  return data
}

// Only the exact Issue body seen by the owner on the labeled event can be imported.
export function approvedIssue(event,current) {
  const {issue,repository,sender,label,action}=event
  if(action!=='labeled'||label?.name!=='approved'||repository.full_name!==repo||
     sender.id!==repository.owner.id||sender.login!==repo.split('/')[0]||
     !Number.isSafeInteger(issue.number)||issue.number<1||issue.pull_request||current.pull_request||
     issue.id!==current.id||issue.number!==current.number||issue.body!==current.body||
     current.state!=='open'||!current.labels.some(l=>l.name==='approved'))
    throw Error('没有有效的所有者审核记录，或投稿在审核后有变更。请重新审核后再次加标签。')
  return issue
}

export function createScene(issue,scenes){
  const data=normalizeSubmission(parseIssue(issue.body),scenes)
  const {cover,...entry}=data
  const id='issue-'+issue.number
  return {...entry, id, rank:-issue.number, galleryRank:-issue.number,
    issue:issue.number, photos:cover?[[id,entry.name+' · 投稿封面']]:[],
    credit:'由社区投稿，使用前请向原作者核对许可。',coverSource:cover}
}

export async function getCover(url){
  const allowedRedirect=new Set(['github.com','user-attachments.githubusercontent.com','private-user-images.githubusercontent.com','github-production-user-asset-6210df.s3.amazonaws.com','objects.githubusercontent.com'])
  const timeout=AbortSignal.timeout(20000)
  let target=new URL(url)
  for(let hop=0;hop<4;hop++){
    const response=await fetch(target,{redirect:'manual',signal:timeout})
    if([301,302,303,307,308].includes(response.status)){
      target=new URL(response.headers.get('location'),target)
      if(target.protocol!=='https:'||target.username||target.password||target.port||!allowedRedirect.has(target.hostname))
        throw Error('封面跳转到不支持的地址')
      continue
    }
    if(!response.ok)throw Error('封面下载失败，请检查图片的公开访问权限')
    const chunks=[]
    let size=0
    for await (const chunk of response.body){
      size+=chunk.length
      if(size>5*1024*1024)throw Error('封面超过 5 MB')
      chunks.push(chunk)
    }
    const bytes=Buffer.concat(chunks)
    if(!(bytes[0]===255&&bytes[1]===216 || bytes.readUInt32BE(0)===0x89504e47 ||
      bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'))throw Error('封面格式不支持')
    return sharp(bytes,{limitInputPixels:25000000}).rotate()
      .resize({width:1200,height:900,fit:'inside',withoutEnlargement:true}).webp({quality:87}).toBuffer()
  }
  throw Error('封面跳转次数过多')
}

async function ingest(){
  const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
  const number=event.issue.number
  if(!Number.isSafeInteger(number))throw Error('无效的 Issue 编号')
  const response=await fetch('https://api.github.com/repos/'+repo+'/issues/'+number,{
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error('读取审核状态失败')
  const issue=approvedIssue(event,await response.json())
  const file='data/scenes.json'
  const scenes=JSON.parse(readFileSync(file,'utf8'))
  if(scenes.some(s=>s.issue===number)){console.log('此投稿已收录，无需重复处理');return}
  const scene=createScene(issue,scenes)
  if(scene.coverSource)writeFileSync('public/images/'+scene.id+'.webp',await getCover(scene.coverSource))
  scenes.push(scene)
  writeFileSync(file,JSON.stringify(scenes,null,2)+'\n')
  console.log('已校验并导入投稿 #'+number)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await ingest()
