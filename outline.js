// Section boundaries and citations are one-based, matching the printed paragraph numbers.
window.EssayOutline = (() => {
  const esc=DSEHub.escapeHtml;
  const count=text=>Array.from(text.replace(/\s/gu,'')).length;
  function mount(book){
    const nodes=[...document.querySelectorAll('.essay .paragraph')];
    const ps=book.paragraphs;
    if(!ps.length||nodes.length!==ps.length)return;
    const sizes=ps.map(p=>count(p.text));
    const total=sizes.reduce((a,b)=>a+b,0);
    if(!total)return;
    const lengthLabel=document.getElementById('essayLength');
    if(lengthLabel)lengthLabel.textContent=total+' 字（含標點）';
    const share=n=>(100*n/total).toFixed(1)+'%';
    const panel=document.createElement('details');
    panel.className='outline-panel';
    panel.id='essayOutline';
    const move=(n,label)=>`<button type="button" data-jump="${n}">${esc(label||'第 '+n+' 段')} ↗</button>`;
    const rows=ps.map((p,i)=>`<div class="ol-row">${move(i+1)}
      <span class="ol-measure"><i style="width:${sizes[i]/Math.max(...sizes)*100}%"></i></span>
      <span>${sizes[i]} 字 · ${share(sizes[i])}</span><p>${esc(p.comment||'此段暫無點評')}</p></div>`).join('');
    panel.innerHTML=`<summary><b>篇幅與段旨</b><span>共 ${ps.length} 段</span></summary>
      <div class="ol-inner"><div class="ol-guide"></div>
      <details class="ol-chart" open><summary>逐段篇幅與點評</summary>
        <p class="ol-hint">橫條以最長一段為準，百分比按全文計算。點選段號可回讀原文。</p>${rows}</details>
      <p class="ol-hint">正文共 ${total} 字，含標點，不計空白及題目。百分比取至小數點後一位。</p></div>`;
    document.querySelector('.reading-toolbar').before(panel);
    let active;
    const back=document.createElement('button');
    back.className='ol-back';
    back.type='button';
    back.textContent='↑ 返回分析';
    back.hidden=true;
    panel.after(back);
    function reset(){
      active?.classList.remove('ol-mark');
      back.hidden=true;
    }
    panel.addEventListener('click',event=>{
      const trigger=event.target.closest('[data-jump]');
      if(!trigger)return;
      reset();
      active=nodes[Number(trigger.dataset.jump)-1];
      active.classList.add('ol-mark');
      active.tabIndex=-1;
      active.focus({preventScroll:true});
      active.scrollIntoView({behavior:'instant',block:'start'});
      back.hidden=false;
      back.onclick=()=>{
        reset();
        trigger.focus({preventScroll:true});
        trigger.scrollIntoView({behavior:'instant',block:'center'});
      };
    });
    panel.addEventListener('toggle',()=>{if(!panel.open)reset()});
    function guide(g){
      let first=1;
      const sections=g.parts.map(([last,title,step,ref,quote,analysis],i)=>{
        const start=first;
        const n=sizes.slice(start-1,last).reduce((a,b)=>a+b,0);
        first=last+1;
        const range=start===last?'第 '+last+' 段':'第 '+start+'–'+last+' 段';
        return {n,html:`<details id="part-${i}" class="ol-part" open>
          <summary><span class="ol-n">${i+1}</span><b>${esc(title)}</b><span>${range} · ${share(n)}</span></summary>
          <p class="ol-step">${esc(step)}</p>
          <p>${esc(analysis)}</p>
          <div class="ol-source">${move(ref)}「${esc(quote)}」</div></details>`};
      });
      const bars=sections.map(({n},i)=>`<button type="button" aria-label="${esc(g.parts[i][1])}，佔 ${share(n)}" data-part="${i}" style="flex:${n}">${i+1}</button>`).join('');
      const links=g.links.map(([a,b,title,why])=>`<section><h4>${esc(title)}</h4>
        <div class="ol-pair">${move(a)}<span>與</span>${move(b)}</div><p>${esc(why)}</p></section>`).join('');
      panel.querySelector('summary b').textContent='篇章結構精讀';
      panel.querySelector('.ol-chart').open=false;
      panel.querySelector('.ol-guide').innerHTML=`<h2>${esc(g.title)}</h2><p>${esc(g.focus)}</p>
        <h3>詳略分布</h3><div class="ol-bar">${bars}</div>
        <p class="ol-hint">色帶寬度代表各部分佔全文的比例。按編號可查看分析。</p>
        <p>${esc(g.weight)}</p><h3>篇章布局與${esc(g.axis)}</h3>
        <div class="ol-sequence">${g.parts.map((p,i)=>`<span><b>${i+1}</b> ${esc(p[2])}</span>`).join('')}</div>
        <div class="ol-controls"><button type="button" data-collapse>收起分段分析</button></div>
        ${sections.map(s=>s.html).join('')}
        <h3>前後對讀</h3>${links}
        <h3>試改一改</h3><p>${esc(g.ask)}</p><details class="ol-answer"><summary>揭示參考思路</summary><p>${esc(g.answer)}</p></details>`;
      const parts=[...panel.querySelectorAll('.ol-part')];
      const toggle=panel.querySelector('[data-collapse]');
      const update=()=>toggle.textContent=parts.some(el=>el.open)?'收起分段分析':'展開分段分析';
      parts.forEach(el=>el.ontoggle=update);
      toggle.onclick=()=>{
        const open=!parts.some(el=>el.open);
        parts.forEach(el=>el.open=open);
        update();
      };
      panel.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{
        const part=parts[Number(b.dataset.part)];
        part.open=true;
        part.querySelector('summary').focus({preventScroll:true});
        part.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
    const params=new URLSearchParams(location.search);
    const direct=params.get('outline')==='1'&&!params.has('paragraph');
    if(direct){
      panel.open=true;
      panel.scrollIntoView({block:'start',behavior:'instant'});
    }
    fetch('data/outlines.json').then(r=>{
      if(!r.ok)throw Error('outline data unavailable');
      return r.json();
    }).then(all=>{
      const g=all[book.id];
      if(!g||g.parts.at(-1)[0]!==ps.length||!g.parts.every(part=>ps[part[3]-1]?.text.includes(part[4])))return;
      guide(g);
    }).catch(()=>{panel.querySelector('.ol-guide').textContent='精讀資料暫時未能載入，仍可查看篇幅與段旨。'});
  }
  return {mount};
})();
