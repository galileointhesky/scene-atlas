import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {site} from '../public/submission.js'

// This is a published proof of control for /scene-atlas/ only, not a personal token.
const key=readFileSync('config/indexnow-key.txt','utf8').trim()
const [before,after]=process.argv.slice(2)
const changed=execFileSync('git',['diff','--name-only',before,after],{encoding:'utf8'}).split('\n')
const urlList=changed.filter(p=>/^(?:(?:scenes|categories)\/[a-z0-9-]+\/|guide\/)?index\.html$/.test(p))
  .map(p=>new URL(p.slice(0,-10),site).href)
if(!urlList.length){
  console.log('No changed URLs to notify')
}else{
  const keyLocation=site+key+'.txt'
  const proof=await fetch(keyLocation,{signal:AbortSignal.timeout(15000)})
  if(!proof.ok || (await proof.text()).trim()!==key)throw Error('Public IndexNow key unavailable')
  const response=await fetch('https://api.indexnow.org/indexnow',{
    method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:new URL(site).host,key,keyLocation,urlList}),
    signal:AbortSignal.timeout(25000)
  })
  console.log('IndexNow HTTP',response.status,'URLs submitted:',urlList.length)
  if(!response.ok)throw Error('IndexNow did not accept the URL list')
}
