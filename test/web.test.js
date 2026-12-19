import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,statSync} from 'node:fs'
import {site,sections} from '../public/submission.js'
import {checkSettings,metadata} from '../scripts/discovery.js'

const data=JSON.parse(readFileSync('data/scenes.json'))
const text=name=>readFileSync('dist/'+name,'utf8')
const sitemap=text('sitemap.xml')
const config=JSON.parse(readFileSync('config/site.json'))
const paths=['','guide/',...Object.keys(sections).map(key=>'categories/'+key+'/'),...data.map(s=>'scenes/'+s.id+'/')]
test('every footer opens the published paths at the root of the Pages custom domain',()=>{
  assert.equal(site,'https://scene-atlas.xyz/')
  assert.equal(text('CNAME').trim(),new URL(site).hostname)
  const expected=[...Object.keys(sections).map(key=>'categories/'+key+'/'),
    'guide/','sitemap.xml','','#add','#about'].map(path=>site+path)
  for(const path of paths){
    const footer=text(path+'index.html').match(/<footer>(.*?)<\/footer>/s)?.[1]
    assert.ok(footer,'missing footer on '+path)
    const links=Array.from(footer.matchAll(/<a href="([^"]+)"/g),m=>new URL(m[1],site+path).href)
    assert.deepEqual(links,expected,'broken footer on '+path)
  }
})
test('complete sitemap, valid canonical, structured data and working static internal links',()=>{
  const titles=new Set()
  const locs=Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
  assert.deepEqual(locs.sort(),paths.map(p=>site+p).sort())
  for(const path of paths){
    const html=text(path+'index.html')
    assert.ok(html.includes('rel="canonical" href="'+site+path+'"'))
    const ld=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
    assert.equal(ld['@graph'][1].url,site+path)
    assert.match(html,/<h1[\s>]/)
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1])
    for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      const u=new URL(m[1],site+path)
      if(!u.href.startsWith(site))continue
      const file=u.pathname.slice(new URL(site).pathname.length)+(u.pathname.endsWith('/')?'index.html':'')
      assert.ok(existsSync('dist/'+file)&&statSync('dist/'+file).isFile(),path+' => '+file)
    }
  }
  assert.equal(titles.size,paths.length)
})
test('all scenes reachable without JS, with project attribution and machine-readable links',()=>{
  const home=text('index.html'),llms=text('llms.txt')
  assert.ok(statSync('dist/index.html').size<statSync('index.html').size/4)
  for (const s of data){
    const path='scenes/'+s.id+'/'
    assert.ok(home.includes('href="/'+path+'"'))
    assert.ok(llms.includes(site+path))
    assert.ok(text(path+'index.html').includes('class="record-info"'))
  }
})
test('analytics is opt-in, offline HTML stays independent, public IDs only',()=>{
  const home=text('index.html')
  assert.equal(home.includes('data-measurement='),!!config.ga4MeasurementId)
  assert.ok(!readFileSync('index.html','utf8').includes('googletagmanager.com'))
  const c=checkSettings({...config,googleSiteVerification:'test-code',ga4MeasurementId:'G-1234567890'})
  const head=metadata({config:c,path:'',title:'test',image:'preview',description:'ok'})
  assert.match(head,/name="google-site-verification" content="test-code"/)
  assert.match(head,/data-measurement="G-1234567890"/)
  assert.throws(()=>checkSettings({...c,ga4MeasurementId:'<script>'}))
})
