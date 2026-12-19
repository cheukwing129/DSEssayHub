// Shared taxonomy for question browsing, search and study links.
window.EssayStudy = (() => {
  const e = DSEHub.escapeHtml;
  const names = {narrative:'記敘抒情文', argumentative:'論說文', descriptive:'描寫文', topic:'話題式', discussion:'談論類', literature:'文學創作'};
  const synonyms = {narrative:'記敘 記敍 記敘文 記敍文 抒情文', argumentative:'議論 議論文 論說', descriptive:'描寫', topic:'開放式', discussion:'談論類', literature:'中國文學科'};
  const legacy = {'人物描寫':'descriptive','景物描寫':'descriptive','圖畫題':'topic'};
  function canonical(value) {
    return legacy[value] || Object.keys(names).find(k => names[k]===value || synonyms[k].split(' ').includes(value)) || value;
  }
  const literature = q => String(q.year).startsWith('文學');
  const type = q => literature(q) ? 'literature' : canonical(q.genre || q.questionType);
  const source = q => DSEHub.formatQuestionSourceYear(q.year)+' '+q.questionNumber;
  const link = q => 'questions.html?'+new URLSearchParams({...(literature(q)?{subject:'literature'}:{}),year:q.year,question:q.questionNumber});
  const keywords = k => [names[k],synonyms[k]].join(' ');
  // Possible teaching angles for prompts without a linked essay.
  const angles={'2017Q2':['th01','th13'],'2016Q2':['th03'],'2015Q2':['th11'],
    '2013Q2':['th01'],'2013Q3':['th04','th13'],'2012Q2':['th04'],
    '2012Q3':['th01','th11'],'2012ppQ3':['th04','th13'],'2026Q3':['th02','th04']};
  function topics(q,articles){
    const ids=new Set(q.relatedArticleIds||[]);
    const tags=articles.filter(a=>ids.has(a.id)).flatMap(a=>a.themeConceptIds||[]);
    return tags.length?[...new Set(tags)]:(angles[q.year+q.questionNumber]||[]);
  }
  function formats(q) {
    const text=q.questionFull || '', list=[];
    if(q.hasImage) list.push('圖畫題');
    if(/為首句/.test(text)) list.push('指定首句');
    if(/為末句/.test(text)) list.push('指定末句');
    if(/續寫/.test(text)) list.push('續寫');
    if((/為題|以此為題/.test(text)&&!text.includes('＿＿'))||literature(q)) list.push('命題');
    if(/＿＿/.test(text)) list.push('半命題');
    if(/：「/.test(text) && (text.match(/：「/g)||[]).length>=2) list.push('對話');
    if(/古語|古人說|俗語說|詩歌|這句話的體會/.test(text)) list.push('引文');
    if(/人物描寫|景物描寫/.test(q.questionType)) list.push(q.questionType);
    return list;
  }
  const choices = (items,placeholder) => '<option value="">'+e(placeholder)+'</option>'+Object.entries(items).map(([v,t])=>`<option value="${e(v)}">${e(t)}</option>`).join('');
  function searchFilters(anchor, questions, refresh) {
    const box=document.createElement('div');
    box.className='study-controls';
    const years=[...new Set(questions.map(q=>String(q.year).replace('文學','')))].sort((a,b)=>parseInt(b)-parseInt(a));
    box.innerHTML='<select aria-label="科目">'+choices({chi:'中國語文科',lit:'中國文學科'},'兩科')+'</select>'+
      '<select aria-label="年份">'+'<option value="">全部年份</option>'+years.map(y=>`<option value="${e(y)}">${e(DSEHub.formatQuestionSourceYear(y))}</option>`).join('')+'</select>'+
      '<select aria-label="文體">'+choices(names,'全部文體')+'</select><button type="button">重設篩選</button>';
    anchor.before(box);
    const fields=[...box.querySelectorAll('select')], keys=['subject','year','genre'];
    const url=new URL(location.href);
    fields.forEach((f,i)=>f.value=url.searchParams.get(keys[i])||'');
    function apply(){
      fields.forEach((f,i)=>f.value?url.searchParams.set(keys[i],f.value):url.searchParams.delete(keys[i]));
      history.replaceState(null,'',url);
      const [subject,year,genre]=fields.map(f=>f.value);
      refresh(q=>(!subject||subject===(literature(q)?'lit':'chi'))&&(!year||String(q.year).replace('文學','')===year)&&(!genre||type(q)===genre),Boolean(subject||year||genre));
    }
    box.onchange=apply;
    box.querySelector('button').onclick=()=>{fields.forEach(f=>f.value='');apply()};
    apply();
  }
  const cache=new Map();
  function read(path) {
    if(!cache.has(path)) cache.set(path,fetch(path).then(r=>{
      if(!r.ok) throw Error(path);
      return r.json();
    }).catch(err=>{cache.delete(path);throw err}));
    return cache.get(path);
  }
  const data=name=>read('data/'+name+'.json');
  // Supplement the existing tags without changing the student text.
  function hasContrast(id,i){return Number(id)===82&&i===5}
  const article=(id,p)=>'article.html?id='+encodeURIComponent(id)+(p==null?'':'&paragraph='+p);
  function modal(title){
    const d=document.createElement('dialog');
    d.className='study-dialog';
    d.setAttribute('aria-label',title);
    d.innerHTML='<header><h2>'+e(title)+'</h2><button type="button">關閉</button></header><div class="study-body"></div>';
    d.querySelector('button').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    document.body.append(d);
    d.showModal();
    return d.lastElementChild;
  }
  function compare(q,items){
    const box=modal(source(q)+'　同題比較');
    box.innerHTML=`<p>${e(q.questionFull)}</p><p class="study-hint">選兩至三篇，看看作者如何用不同材料回應同一個題眼。</p>
      ${items.map((a,i)=>`<label class="study-pick"><input type="checkbox" value="${a.id}" ${i<2?'checked':''}><span><b>篇章 ${a.id}</b>${DSEHub.featureLine(a)}${e(a.summary)}</span></label>`).join('')}
      <div class="study-controls"><button type="button">比較所選篇章</button><span role="status"></span></div><div class="study-result"></div>`;
    const result=box.lastElementChild, status=box.querySelector('[role=status]');
    const inputs=[...box.querySelectorAll('input')];
    let version=0;
    function select(){
      version++;
      const chosen=inputs.filter(x=>x.checked);
      inputs.forEach(x=>x.disabled=chosen.length===3&&!x.checked);
      box.querySelector('button').disabled=chosen.length<2;
      status.textContent='已選 '+chosen.length+' 篇';
      result.replaceChildren();
      return chosen.map(x=>items.find(a=>String(a.id)===x.value));
    }
    box.onchange=select;
    select();
    box.querySelector('button').onclick=async()=>{
      const selected=select(),current=version;
      status.textContent='載入中…';
      try{
        const books=await Promise.all(selected.map(a=>read(a.file)));
        if(current!==version)return;
        const rows=[
          ['選材與立意',(_,a)=>DSEHub.featureLine(a)+e(a.summary)],
          ['開首',b=>excerpt(b,0)],
          ['行文脈絡',b=>b.paragraphs.map((p,i)=>p.comment?`<p><a href="${article(b.id,i)}">第 ${i+1} 段</a>　${e(p.comment)}</p>`:'').join('')],
          ['收結與點題',b=>excerpt(b,b.paragraphs.length-1)],
          ['寫法分析',b=>(b.topicAnalysis?.referenceAnswerPoints||[]).map(x=>'<p>'+e(x)+'</p>').join('')||'可參閱上方段旨點評。']
        ];
        function excerpt(b,i){return `<a href="${article(b.id,i)}">第 ${i+1} 段</a>　${e(b.paragraphs[i].text)}`}
        result.innerHTML=rows.map(([title,fn],i)=>`<details ${i===0?'open':''}><summary>${title}</summary><div class="study-columns" style="--cols:${books.length}">${books.map((b,j)=>`<section><h4><a href="${article(b.id)}">篇章 ${b.id} ↗</a> · ${e(names[selected[j].genre])}</h4>${fn(b,selected[j])}</section>`).join('')}</div></details>`).join('')+
          '<p class="study-hint">試把其中一篇的結尾移到另一篇。哪些細節會失去照應？哪一篇的轉折最有說服力？</p>';
        status.textContent='已比較 '+books.length+' 篇';
        result.scrollIntoView({block:'start'});
      }catch{if(current===version)status.textContent='未能載入篇章，請再試。'}
    };
  }
  async function examples(t){
    const box=modal(t.name+' · 範文實例');
    box.innerHTML='<p>'+e(t.description)+'</p><div></div><button type="button">更多例子</button>';
    const list=box.children[1], next=box.lastElementChild;
    let candidates,offset=0;
    next.onclick=async()=>{
      next.disabled=true;
      next.textContent='載入中…';
      try{
        if(!candidates){
          const [items,index]=await Promise.all([data('articles'),data('search-index')]);
          const matches=new Set(index.filter(a=>a.techniques.includes(t.name)).map(a=>a.id));
          candidates=items.filter(a=>matches.has(a.id)||t.id==='tag_dynamic_static'&&a.id===82);
        }
        const books=await Promise.all(candidates.slice(offset,offset+3).map(a=>read(a.file)));
        books.forEach((b,j)=>{
          const a=candidates[offset+j];
          const hits=b.paragraphs.map((p,i)=>({p,i})).filter(({p,i})=>p.techniqueTagIds?.includes(t.id)||t.id==='tag_dynamic_static'&&hasContrast(a.id,i));
          if(!hits.length)return;
          const {p,i}=hits[0];
          const note=t.id==='tag_dynamic_static'?'樹下「車水馬龍」，樹上的蛾卻「一動不動」。城市愈繁忙，蛾的靜止便愈突出，帶出牠靠隱蔽求生的本領。':p.comment;
          list.insertAdjacentHTML('beforeend',`<section><h3>${e(source(a.relatedQuestions[0]))} · 篇章 ${a.id}</h3>
            <blockquote>${e(p.text)}</blockquote><details><summary>查看段旨與點評</summary>${e(note||'試找出這段文字中最能表現手法的詞句。')}</details>
            <div class="study-controls">${hits.map(h=>`<a href="${article(a.id,h.i)}">讀第 ${h.i+1} 段 ↗</a>`).join('')}</div></section>`);
        });
        offset+=books.length;
        next.hidden=offset>=candidates.length;
        next.textContent='更多例子';
      }catch{next.textContent='載入失敗，按此重試'}
      next.disabled=false;
    };
    next.click();
    const prompt=t.id==='tag_foreshadowing'?'先安排一個看似平常的動作，再寫一個讓讀者重新理解這個動作的結尾。':t.category==='論說手法'?'以「競爭有助人成長」為題，運用這種手法寫一段論述。':'以「放學後的課室」為題，運用這種手法寫三句，再試刪去這種手法，比較兩個版本。';
    box.insertAdjacentHTML('beforeend','<p class="study-hint">仿寫練習　'+e(prompt)+'</p>');
  }
  async function materials(){
    const box=modal('主題素材庫');
    box.textContent='載入中…';
    try{
      const [themes,items]=await Promise.all([data('themes'),data('articles')]);
      box.innerHTML='<div class="study-controls"><select aria-label="立意主題">'+themes.map(t=>`<option value="${e(t.id)}">${e(t.name)}</option>`).join('')+'</select><label><input type="checkbox"> 只看我的收藏</label></div><div></div>';
      const render=()=>{
        const theme=themes.find(t=>t.id===box.querySelector('select').value);
        const saved=DSEHub.storage.readArray('materialBank');
        const mine=box.querySelector('input').checked;
        const rows=items.filter(a=>a.themeConceptIds?.includes(theme.id)).map(a=>{
          const notes=saved.filter(n=>String(n?.articleId)===String(a.id)&&Number.isInteger(n.paragraphIndex));
          if(mine&&!notes.length)return '';
          const q=a.relatedQuestions[0];
          return `<section><h3><a href="${article(a.id)}">篇章 ${a.id}</a>　<a href="${e(link(q))}">${e(source(q))} · 審題</a></h3><p>${e(a.summary)}</p>${notes.map(n=>`<blockquote><a href="${article(a.id,n.paragraphIndex)}">收藏段落</a>　${e(n.text)}</blockquote>`).join('')}</section>`;
        }).filter(Boolean);
        box.lastElementChild.innerHTML=`<p>${e(theme.description)} · ${rows.length} 篇</p>
        <details><summary>一材多用練習</summary>從下列篇章挑一個片段，保留人物和事件，改寫成另一道題目的結尾。試比較兩題要詳寫的細節。<p>例如同樣寫比賽失誤，寫「心結」時可詳寫自己怎樣放下自責，寫「知己」時可詳寫同伴怎樣看出自己未說出口的憂慮。</p></details>${rows.join('')||'這個主題暫無符合條件的素材。可在範文段落選單加入收藏。'}`;
      };
      box.onchange=render;
      render();
    }catch{box.textContent='素材未能載入，請重新開啟。'}
  }
  async function readingLists(holder){
    const shared=new URLSearchParams(location.search).get('read');
    const mine=DSEHub.storage.readArray('essayList');
    if(!shared&&!mine.length)return;
    const items=await data('articles');
    const byId=new Map(items.map(a=>[a.id,a]));
    for(const [title,ids,opened] of [['我的閱讀清單',mine,false],['指定閱讀清單',(shared||'').split(',').map(Number),true]]){
      const safe=[...new Set(ids)].filter(id=>byId.has(id));
      if(!safe.length)continue;
      const el=document.createElement('details');
      el.className='study-list';
      el.open=opened;
      el.innerHTML='<summary>'+title+' · '+safe.length+' 篇</summary>'+safe.map(id=>{
        const a=byId.get(id);
        return `<p><a href="${article(id)}">${e(source(a.relatedQuestions[0]))} · 篇章 ${id}</a>　${e(a.summary)}</p>`;
      }).join('');
      if(!opened){
        const url=new URL('index.html',location.href);
        url.searchParams.set('read',safe.join(','));
        el.insertAdjacentHTML('beforeend',`<label>分享清單連結（只含篇章編號）<input readonly value="${e(url.href)}"></label>`);
        el.querySelector('input').onclick=event=>event.target.select();
      }
      holder.after(el);
    }
  }
  function home(){
    const holder=document.querySelector('.hero-actions');
    holder.insertAdjacentHTML('afterend','<div class="study-controls"><a href="questions.html?view=overview">歷屆試題總覽</a><button type="button" id="bank">主題素材庫</button><a href="techniques.html">手法實例</a></div>');
    document.querySelector('#bank').onclick=materials;
    readingLists(holder).catch(()=>holder.insertAdjacentHTML('afterend','<p>清單暫時未能載入。</p>'));
    const last=DSEHub.storage.readObject('essayLast');
    if(Number.isInteger(last.id)&&Number.isInteger(last.p))holder.insertAdjacentHTML('afterend',`<p class="study-hint"><a href="${article(last.id,last.p)}">繼續閱讀篇章 ${last.id} · 第 ${last.p+1} 段 →</a></p>`);
  }
  return {modal,hasContrast,topics,names,type,canonical,keywords,source,link,formats,searchFilters,compare,examples,materials,home};
})();
