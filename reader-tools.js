EssayStudy.reader = function(index,book,items){
  const {storage,escapeHtml:e}=DSEHub;
  const {source,link,compare}=EssayStudy;
  const q=index.relatedQuestions[0];
  const peers=items.filter(a=>a.relatedQuestions.some(r=>String(r.year)===String(q.year)&&r.questionNumber===q.questionNumber));
  const one=s=>document.querySelector(s);
  const paragraphs=[...document.querySelectorAll('.essay .paragraph')];
  const box=document.createElement('div');
  box.className='study-reader';
  box.innerHTML=`<div class="study-controls">
    <button type="button" data-do="plan" aria-pressed="false">先想後讀</button>
    ${peers.length>1?'<button type="button" data-do="compare">同題比較</button>':''}
    <button type="button" data-do="tools" aria-expanded="false">閱讀與教學工具</button>
    </div>
    <div class="study-panel" hidden>
      <div class="study-controls">
        <label>字級 <select data-setting="size"><option value="">預設</option><option>18px</option><option>21px</option><option>24px</option><option>28px</option></select></label>
        <label>行距 <select data-setting="line"><option value="">預設</option><option>1.6</option><option>2</option><option>2.4</option></select></label>
        <label><input type="checkbox" data-setting="night"> 深色正文</label>
        <label><input type="checkbox" data-setting="tags"> 隱藏手法</label>
        <label><input type="checkbox" data-setting="notes"> 隱藏段評</label>
      </div>
      <div class="study-controls">
        <button type="button" data-do="teach">課堂投影</button>
        <button type="button" data-do="sheet">列印工作紙</button>
        <button type="button" data-do="list">加入閱讀清單</button>
        <a href="${e(link(q))}">返回同年試題</a>
      </div>
      <div class="study-controls"><label>分享段落 <select id="shareParagraph">${paragraphs.map((_,i)=>`<option value="${i}">第 ${i+1} 段</option>`).join('')}</select></label>
      <button type="button" data-do="share">複製連結</button></div>
      <div class="study-message" role="status"></div>
    </div>`;
  one('.article-main').prepend(box);
  const btn=key=>box.querySelector('[data-do="'+key+'"]');
  const panel=box.querySelector('.study-panel');
  const msg=box.querySelector('.study-message');
  btn('tools').onclick=()=>{panel.hidden=!panel.hidden;btn('tools').setAttribute('aria-expanded',String(!panel.hidden))};
  if(btn('compare'))btn('compare').onclick=()=>compare(q,peers);
  if(index.features){
    const f=index.features;
    const related=new URLSearchParams({type:index.genre,structure:f.structure});
    const picker=document.createElement('details');
    picker.className='practice-note reader-features';
    picker.innerHTML=`<summary>範文特色與仿寫</summary>${DSEHub.featureLine(index)}
      <p>選材 · ${e(f.material)}　<a href="genre.html?${e(related)}">找同類寫法 →</a></p>`;
    one('.article-main').append(picker);
    one('.article-analysis')?.before(picker);
  }
  const train=one('#trainingCard');
  const essay=one('.essay');
  const reference=one('#trainingReference');
  btn('plan').onclick=()=>{
    if(document.body.classList.contains('focus-reading-mode'))one('#readingModeToggle').click();
    const active=document.body.classList.toggle('study-plan');
    btn('plan').textContent=active?'揭示範文':'先想後讀';
    btn('plan').setAttribute('aria-pressed',String(active));
    if(active){
      train.open=true;
      reference.hidden=true;
      one('#trainingRevealBtn').textContent='查看審題參考';
      one('#trainingRevealBtn').setAttribute('aria-expanded','false');
      one('#trainingAnswerTextarea').focus({preventScroll:true});
      box.scrollIntoView({block:'start'});
    }else{
      if(!one('#studyReflect')){
        const hint=document.createElement('p');
        hint.id='studyReflect';
        hint.className='study-hint';
        hint.textContent='對照你的構思，作者詳寫了甚麼？試在筆記面板的「個人反思」記下一個可以借鑑的做法。';
        essay.after(hint);
      }
      essay.scrollIntoView({block:'start'});
    }
  };
  const prefs=storage.readObject('essayDisplay');
  const settings=[...box.querySelectorAll('[data-setting]')];
  function update(){
    for(const f of settings){
      const k=f.dataset.setting;
      if(f.type==='checkbox'){
        prefs[k]=f.checked;
        essay.classList.toggle('study-'+k,f.checked);
      }else{
        prefs[k]=f.value;
        essay.style.setProperty('--study-'+k,f.value);
      }
    }
  }
  settings.forEach(f=>{
    const v=prefs[f.dataset.setting];
    if(f.type==='checkbox')f.checked=v===true;
    else f.value=v||'';
    f.onchange=()=>{update();storage.writeJson('essayDisplay',prefs)};
  });
  update();
  function remember(){
    if(document.body.classList.contains('study-plan'))return;
    const i=paragraphs.findIndex(p=>p.getBoundingClientRect().bottom>innerHeight*.35);
    storage.writeJson('essayLast',{id:Number(index.id),p:i<0?Math.max(0,paragraphs.length-1):i});
  }
  window.addEventListener('pagehide',remember);
  const readingList=()=>storage.readArray('essayList').filter(n=>items.some(a=>a.id===n));
  function listLabel(){btn('list').textContent=readingList().includes(index.id)?'移出閱讀清單':'加入閱讀清單'}
  listLabel();
  btn('list').onclick=()=>{
    const old=readingList();
    const ids=old.includes(index.id)?old.filter(n=>n!==index.id):[...old,index.id];
    msg.textContent=storage.writeJson('essayList',ids)?'清單已存於此瀏覽器，可在首頁查看及分享。':'未能儲存清單。';
    listLabel();
  };
  btn('share').onclick=async()=>{
    const url=new URL('article.html',location.href);
    url.search=new URLSearchParams({id:index.id,paragraph:one('#shareParagraph').value});
    try{await navigator.clipboard.writeText(url.href);msg.textContent='段落連結已複製。'}
    catch{msg.textContent=url.href}
  };
  const open=EssayStudy.modal;
  btn('teach').onclick=()=>{
    const stage=open(source(q)+' · 課堂投影');
    stage.parentElement.classList.add('study-stage');
    stage.innerHTML=`<div class="study-controls"><button>上一段</button><select aria-label="投影段落">${one('#shareParagraph').innerHTML}</select><button>下一段</button><button>揭示手法</button><button>揭示段評</button></div><div></div>`;
    const [prev,next,tags,notes]=stage.querySelectorAll('button');
    const current=stage.querySelector('select');
    current.value=one('#shareParagraph').value;
    function show(){
      const i=Number(current.value),p=book.paragraphs[i];
      prev.disabled=i===0;
      next.disabled=i===paragraphs.length-1;
      const names=[...paragraphs[i].querySelectorAll('.technique-tag')].map(x=>x.textContent);
      stage.lastElementChild.innerHTML=`<p>${e(p.text)}</p><p class="study-hint" hidden>${e(names.join('、')||'這段未標記手法。')}</p><p hidden>${e(p.comment||'這段未有點評。')}</p>`;
      [tags,notes].forEach((button,j)=>{
        const target=stage.lastElementChild.children[j+1];
        const label=j?'段評':'手法';
        button.textContent='揭示'+label;
        button.onclick=()=>{target.hidden=!target.hidden;button.textContent=(target.hidden?'揭示':'收起')+label};
      });
      stage.parentElement.scrollTop=0;
    }
    prev.onclick=()=>{current.selectedIndex--;show()};
    next.onclick=()=>{current.selectedIndex++;show()};
    current.onchange=show;
    show();
  };
  btn('sheet').onclick=()=>{
    const sheet=open('列印工作紙');
    sheet.innerHTML=`<p>選取段落範圍，列印或另存為 PDF。</p><div class="study-controls">
      <label>由 <select>${one('#shareParagraph').innerHTML}</select></label>
      <label>至 <select>${one('#shareParagraph').innerHTML}</select></label>
      <label><input type="checkbox"> 教師版（附手法及段評）</label><button>列印</button></div><p role="status"></p>`;
    const [first,last]=sheet.querySelectorAll('select');
    last.selectedIndex=paragraphs.length-1;
    sheet.querySelector('button').onclick=()=>{
      const a=first.selectedIndex,b=last.selectedIndex;
      if(a>b){sheet.lastElementChild.textContent='起始段落不能在結束段落之後。';return}
      const teacher=sheet.querySelector('input').checked;
      const copy=one('.article-print-copy');
      const old=[...copy.childNodes];
      const prompt=one('.article-question-prompt');
      copy.innerHTML=`<h1>${e(source(q))} · 篇章 ${index.id} · ${teacher?'教師':'學生'}工作紙</h1><p>班別 __________　姓名 ______________　日期 __________</p><p>${e(prompt?.querySelector('p')?.textContent||one('.article-header h1').textContent)}</p><p>一、圈出題眼，寫下選材時要注意的限制。</p><br><p>二、閱讀以下段落，指出手法並引用原文說明效果。</p>`;
      const image=one('.article-header img.article-question-image');
      if(image){const cloned=image.cloneNode();cloned.style.maxWidth='100%';cloned.loading='eager';copy.append(cloned)}
      for(let i=a;i<=b;i++){
        const tags=[...paragraphs[i].querySelectorAll('.technique-tag')].map(x=>x.textContent).join('、');
        copy.insertAdjacentHTML('beforeend',`<p>（${i+1}）${e(book.paragraphs[i].text)}</p>`+(teacher?`<p>手法　${e(tags||'—')}<br>段評　${e(book.paragraphs[i].comment||'—')}</p>`:'<p>手法 __________________　效果 ____________________________________</p><br>'));
      }
      sheet.parentElement.close();
      const restore=()=>copy.replaceChildren(...old);
      window.addEventListener('afterprint',restore,{once:true});
      try{window.print()}finally{restore();window.removeEventListener('afterprint',restore)}
    };
  };
};
