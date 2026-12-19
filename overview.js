// Concise teaching labels for prompts without a title in the question index.
window.ExamOverview = (() => {
  const titles = {
    2021:['一心是我的知己','隱藏','富足的物質條件與成長'],
    2020:['嚴以律己，寬以待人','微笑以對','送禮之我見'],
    2019:['這一句話，我會記上一輩子','想想別人','讀書無用'],
    2018:['重遊舊地所見有感','禁區','談知己／談敵人'],
    2017:['自此之後，我終於解開了心結','足印','談憤怒'],
    2016:['熱鬧過後，我卻感到失落','在＿＿之中找到快樂','傳統與創新'],
    2015:['沒有手提電話的一天','夢想與現實','獨學而無友'],
    2014:['必要的沉默','不做第一，也不做最後','陽光與陰影'],
    2013:['己所不欲，勿施於人','成長','如何消除偏見'],
    2012:['我最敬愛的唐老師','刺蝟取暖的啟示','善用休學年'],
    '2012pp':['一次重大抉擇','物質生活與快樂','紛爭源於不自知']
  };
  const e=DSEHub.escapeHtml;
  const label=q=>q.title||titles[q.year]?.[Number(q.questionNumber.slice(1))-1]||q.questionFull;
  function cell(q){
    if(!q)return '<td class="ov-empty">—</td>';
    const count=new Set(q.relatedArticleIds).size;
    const external=q.sampleLinks?.length||0;
    const kind=EssayStudy.names[EssayStudy.type(q)];
    const formats=EssayStudy.formats(q).filter(t=>t!=='命題'||kind!=='文學創作');
    return `<td><a href="${e(EssayStudy.link(q))}">
      <b>${e(label(q))}</b><span>${e([kind,...formats].join(' · '))}</span>
      <small class="${count?'':'ov-none'}">${count?count+' 篇範文':'未有範文'}${external?' · 外部示例 '+external+' 份':''}</small>
      </a></td>`;
  }
  function distribution(title,rows,values,control){
    const counts=new Map();
    for(const q of rows)for(const value of new Set(values(q)))counts.set(value,(counts.get(value)||0)+1);
    if(!counts.size)return '';
    const bars=[...counts].sort((a,b)=>b[1]-a[1]).map(([value,count])=>{
      const name=[...control.options].find(o=>o.value===value)?.textContent||value;
      return `<button type="button" data-control="${e(control.id)}" data-choice="${e(value)}"><span>${e(name)}</span><i aria-hidden="true" style="--ratio:${100*count/rows.length}%"></i><b>${count} 題</b></button>`;
    });
    return '<section><h3>'+title+'</h3>'+bars.join('')+'</section>';
  }
  function draw(element,rows,lit){
    if(!rows.length){
      element.innerHTML='<p class="status-text">沒有符合條件的試題，請清除部分篩選。</p>';
      return;
    }
    const years=new Map(), ids=new Set();
    let compare=0,missing=0;
    for(const q of rows){
      if(!years.has(q.year))years.set(q.year,new Map());
      years.get(q.year).set(q.questionNumber,q);
      q.relatedArticleIds.forEach(id=>ids.add(id));
      if(q.relatedArticleIds.length>1)compare++;
      if(!q.relatedArticleIds.length)missing++;
    }
    const columns=lit?['Q1','Q2']:['Q1','Q2','Q3'];
    const body=[...years].map(([year,parts])=>`<tr><th scope="row">${e(DSEHub.formatQuestionSourceYear(year).replace('文學',''))}</th>${columns.map(key=>cell(parts.get(key))).join('')}</tr>`).join('');
    const stats=(!lit?distribution('題型',rows,q=>[EssayStudy.type(q)],document.getElementById('typeFilter'))+
      distribution('命題形式',rows,EssayStudy.formats,document.getElementById('formatFilter')):'')+
      distribution('立意方向',rows,q=>q.angles,document.getElementById('themeFilter'));
    const opened=element.querySelector('details')?.open;
    element.innerHTML=`<div class="ov-metrics"><b>${rows.length} 題</b><span>站內範文 <b>${ids.size} 篇</b></span><span>可比較 <b>${compare} 題</b></span><span>未有範文 <b>${missing} 題</b></span></div>
      <details ${opened?'open':''}><summary>查看${lit?'立意方向':'題型、形式及立意'}分布</summary>
      <p>按統計列可加入篩選。橫條顯示佔目前題數的比例。一題可有多種形式及立意，立意按範文及建議角度歸納。</p>
      <div class="ov-stats">${stats}</div></details>
      <p>點選題目可看原題和審題分析。部分題名為摘要，外部示例另計。${rows.some(q=>q.year==='2012pp')?'統計包括練習卷。':''}<span class="ov-slide">左右滑動可查看其他題號。</span></p>
      <div class="ov-scroll" tabindex="0" role="region" aria-label="按年份及題號瀏覽，窄屏可左右滑動">
      <table class="${lit?'ov-lit':''}"><caption>${lit?'中國文學科':'中國語文科'}歷屆試題總覽</caption>
      <thead><tr><th scope="col">年份</th>${columns.map((k,i)=>`<th scope="col">第${'一二三'[i]}題</th>`).join('')}</tr></thead>
      <tbody>${body}</tbody></table></div>`;
  }
  return {draw,label};
})();
