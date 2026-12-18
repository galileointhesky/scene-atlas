'use strict'
for(const thumb of document.querySelectorAll('.slides a')){
  thumb.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    const focus=document.querySelector('.focus-photo')
    const alt=thumb.querySelector('img').alt
    focus.href=thumb.href
    focus.querySelector('img').src=thumb.href
    focus.querySelector('img').alt=alt
    document.getElementById('photo-name').textContent=alt
    for(const item of document.querySelectorAll('.slides a'))item.setAttribute('aria-current',String(item===thumb))
  })
}
const copy=document.querySelector('#share')
if(copy){
  copy.hidden=false
  const markup=copy.innerHTML
  let timer
  copy.onclick=async()=>{
    const url=document.querySelector('link[rel="canonical"]').href
    try{
      await navigator.clipboard.writeText(url)
      copy.textContent='已复制链接'
      clearTimeout(timer)
      timer=setTimeout(()=>copy.innerHTML=markup,2000)
    }catch{
      window.prompt('复制场景链接',url)
    }
  }
}
