function showForm(){
  const hint={
    name:'如 大连理工大学凌水校区', source:'https://github.com/…',country:'如 中国',location:'如 辽宁 · 大连',
    author:'原作者或团队',platform:'如 Blender',license:'如 CC BY 4.0',
    description:'介绍场景范围、特色与打开方式',demo:'https://…',download:'https://…',
    cover:'GitHub 附件或 raw.githubusercontent.com 图片链接'
  }
  function field(key,full=false) {
    const [name,max]=fields[key]
    const optional=['download','cover','demo'].includes(key)
    const attrs=`name="${key}" maxlength="${max}" placeholder="${hint[key]||''}" ${optional?'':'required'}`
    let control=`<input type="${optional||key==='source'?'url':'text'}" ${attrs}>`
    if(key==='category')control=`<select name="category">${Object.values(sections).map(k=>'<option>'+k+'</option>').join('')}</select>`
    if(key==='description')control=`<textarea rows="3" ${attrs}></textarea>`
    return `<label class="${full?'full':''}">${name}${control}</label>`
  }
  openDialog('plain add',`<h2 id="dialog-title">收录场景</h2>
    <p>填写资料后，登录 GitHub 确认提交公开 Issue。审核通过后，场景会自动加入图鉴。${offline?'提交需要联网。':''}</p>
    <form id="add-form">
      ${field('source',true)}${field('name',true)}
      ${['category','platform','country','location','author','license'].map(k=>field(k)).join('')}
      ${field('description',true)}
      <details class="full extra"><summary>封面、在线演示与工程下载（选填）</summary>
        ${field('cover',true)}
        <small>也可在 GitHub 的「封面图片」栏粘贴有权展示的图片，替换原有占位文字。支持 JPG、PNG、WebP，最大 5 MB。</small>
        ${field('demo',true)}${field('download',true)}
      </details>
      <div id="message" class="full" role="alert" hidden></div>
      <div class="full buttons"><button class="secondary" type="button">取消</button>
        <button type="submit" class="primary">前往 GitHub 投稿 ${icon('next')}</button>
      </div>
    </form>
    <p class="issue-links">${link(issues+'/new?template=scene.yml','直接在 GitHub 填写')} · ${link(issues,'查看投稿进度')}</p>`)
  const form=$('#add-form'), message=$('#message')
  $('button.secondary',form).onclick=closeDialog
  form.onsubmit=e=>{
    e.preventDefault()
    try {
      const raw=Object.fromEntries(new FormData(form))
      raw.description=raw.description.replace(/\s+/g,' ').trim()
      const data=normalizeSubmission(raw,scenes)
      const url=issueDraft(data)
      message.hidden=false
      message.classList.add('tip')
      if(url.length>7500){
        message.innerHTML='资料较长，请复制下方内容，在 '+link(issues+'/new?title='+encodeURIComponent('[场景投稿] '+data.name),'GitHub 新建 Issue')+' 时粘贴到正文。<textarea readonly rows="4"></textarea>'
        const copy=$('textarea',message)
        copy.value=issueBody(data)
        copy.select()
      }else{
        message.innerHTML='请在 GitHub 确认创建 Issue 后再关闭本页。'+link(url,'重新打开投稿页')
        window.open(url,'_blank','noopener,noreferrer')
      }
    }catch(error){
      message.hidden=false
      message.classList.remove('tip')
      message.textContent=error.message
    }
  }
}

route()
if(document.documentElement.classList.contains('static-catalog'))render()
