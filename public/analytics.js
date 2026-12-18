// Only included in the online build when the owner has configured a public GA4 ID.
;(()=>{
  const id=document.currentScript.dataset.measurement
  if(!/^G-[A-Z0-9]{5,24}$/.test(id)||location.protocol!=='https:'||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
  const key='scene-atlas:analytics-consent'
  let choice
  try{choice=localStorage.getItem(key)}catch{return}
  function start(){
    if(window.atlasEvent)return
    const script=document.createElement('script')
    script.async=true
    script.src='https://www.googletagmanager.com/gtag/js?id='+id
    window.dataLayer=window.dataLayer||[]
    function gtag(){window.dataLayer.push(arguments)}
    gtag('js',new Date())
    let referral=''
    try{referral=new URL(document.referrer).origin}catch{}
    gtag('config',id,{page_location:location.origin+location.pathname,page_referrer:referral,
      allow_google_signals:false,allow_ad_personalization_signals:false})
    window.atlasEvent=(name,data)=>gtag('event',name,data)
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[data-project]')
      if(a)window.atlasEvent('resource_click',{scene_id:a.dataset.project,resource_type:a.dataset.action})
    })
    document.head.append(script)
  }
  const box=document.createElement('aside')
  box.className='privacy'
  box.setAttribute('aria-label','访问统计设置')
  box.innerHTML='<p>是否允许使用 Google Analytics 统计浏览量、访问来源和场景点击？同意后会使用统计 Cookie，可在页脚随时更改。</p><button class="secondary" value="no">拒绝</button><button class="primary" value="yes">允许</button>'
  const button=document.createElement('button')
  button.textContent='统计设置'
  button.onclick=()=>{box.hidden=false}
  document.querySelector('footer .directory-nav').append(button)
  box.onclick=e=>{
    const value=e.target.closest('button')?.value
    if(!value)return
    box.hidden=true
    try{localStorage.setItem(key,value)}catch{return}
    if(value==='yes')start()
    else if(window.atlasEvent){
      window['ga-disable-'+id]=true
      location.reload()
    }
  }
  box.hidden=!!choice
  document.body.append(box)
  if(choice==='yes')start()
})()
