import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {approvedIssue,createScene,parseIssue} from '../scripts/ingest.js'
import {fields,issueBody,issueDraft,repo,sections} from '../public/submission.js'
import {groups,gallery} from '../scripts/readme.js'
import {page} from '../scripts/catalog.js'
import {selectScenes} from '../public/scenes.js'
import {makeCard} from '../scripts/thumbnail.js'
import sharp from 'sharp'
const scenes=JSON.parse(readFileSync('data/scenes.json','utf8'))
const sample={name:'测试园区',author:'Test',country:'中国',location:'测试市',platform:'WebGL',
  category:'城市',source:'https://example.org/dummy-atlas-test',description:'一座城市',license:'CC BY 4.0',
  demo:'https://example.org/view',download:'',cover:''}
const make=(override={})=>({body:issueBody({...sample,...override}),number:999999})
test('GitHub form, website draft and parser agree',()=>{
  const template=readFileSync('.github/ISSUE_TEMPLATE/scene.yml','utf8')
  for(const [h] of Object.values(fields))assert.ok(template.includes('label: '+h+'\n'))
  assert.deepEqual(parseIssue(new URL(issueDraft(sample)).searchParams.get('body')),sample)
  const url='https://github.com/user-attachments/assets/58f00fac-f878-4414-a784-123456789abc'
  for(const cover of ['![scene]('+url+')','<img width="100" src="'+url+'" />'])
    assert.equal(createScene(make({cover}),[]).coverSource,url)
})
test('owner only, approval is bound to exact open issue',()=>{
  const issue={...make(),state:'open',labels:[{name:'approved'}],id:123}
  const event={issue,action:'labeled',repository:{full_name:repo,owner:{id:33}},sender:{id:33,login:'galileointhesky'},label:{name:'approved'}}
  assert.equal(approvedIssue(event,issue),issue)
  for(const invalid of [{state:'closed'},{labels:[]},{body:'edited'},{pull_request:{}}])
    assert.throws(()=>approvedIssue(event,{...issue,...invalid}))
  assert.throws(()=>approvedIssue({...event,sender:{id:123}},issue))
  assert.throws(()=>approvedIssue({...event,label:{name:'rejected'}},issue))
})
test('reject duplicate projects, bad URLs, malformed fields and untrusted cover sources',()=>{
  for(const overrides of [{source:scenes[0].source+'/'},{source:'javascript:alert(1)'},{category:'unknown'},
    {name:''},{download:'https://user:pass@example.org/file'},{cover:'https://internal.foo/cover.jpg'}])
    assert.throws(()=>createScene(make(overrides),scenes))
  assert.throws(()=>parseIssue(make().body+'\n### 场景名称\nfake'))
})
test('website has every item, README caps each category at six, including new arrivals',()=>{
  const more=[...scenes]
  for(const [i,category] of Object.values(sections).entries()){
    for(let j=0;j<8;j++){
      const number=100000+i*10+j
      more.push(createScene({...make({category,source:'https://example.org/sample/'+number}),number},more))
    }
  }
  for(const g of groups(more)){
    assert.equal(g.visible.length,6)
    assert.ok(g.visible.every(s=>s.issue))
    assert.equal(selectScenes(more,{filter:g.label}).length,g.total)
  }
  assert.equal(gallery(more).match(/\/scenes\//g).length,24)
  const actual=readFileSync('README.md','utf8')
  assert.ok(actual.includes(gallery(scenes)))
  assert.equal(actual.match(/\/scenes\//g).length,groups(scenes).reduce((sum,g)=>sum+g.visible.length,0))
  assert.equal(selectScenes(more).length,more.length)
})
test('built offline page has initial cards, embedded assets and valid JS',()=>{
  const html=readFileSync('index.html','utf8')
  assert.equal(html.match(/<article class="card" data-id="[\w-]+"/g).length,scenes.length)
  assert.ok(!html.includes('/api/scenes'))
  assert.ok(html.includes('data:image/webp;base64,'))
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
})
test('strings from the Issue cannot create HTML or break inline JS',()=>{
  const scene=createScene(make({name:'</script><script>alert(1)</script>',description:'"><svg onload=bad()>'}),[])
  const html=page([scene])
  assert.ok(!html.includes(scene.name))
  assert.ok(!gallery([scene]).includes('<svg onload'))
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
})
test('default preview renders a real card for submissions without images',async t=>{
  const tmp=await import('node:os')
  const dest=tmp.tmpdir()+'/atlas-test-'+crypto.randomUUID()+'.webp'
  await makeCard(createScene(make(),[]),dest)
  t.after(async()=>{await (await import('node:fs/promises')).unlink(dest)})
  const img=await sharp(dest).metadata()
  assert.equal(img.width,532)
  assert.equal(img.height,446)
})
