(()=>{
  const one=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
  const shelf='belin.journal.saved.v1',banner=one('.notify');
  let expiry;
  function message(text){
    clearTimeout(expiry);banner.textContent=text;banner.hidden=false;
    expiry=setTimeout(()=>{banner.hidden=true},2800);
  }
  function load(){
    try{
      const data=JSON.parse(localStorage.getItem(shelf)||'[]');
      return new Set(Array.isArray(data)?data.filter(v=>typeof v==='string'):[]);
    }catch{return new Set()}
  }
  let saved=load();
  const deck=one('.front'),form=one('#find'),field=one('#phrase'),cards=all('[data-story]');
  function marks(){
    for(const button of all('[data-save]')){
      const yes=saved.has(button.dataset.save);
      button.setAttribute('aria-pressed',String(yes));
      const label=yes?'Убрать из сохранённых':'Сохранить статью';
      button.setAttribute('aria-label',label);
      button.title=label;
    }
    const number=one('[data-count]');
    number.hidden=!saved.size;number.textContent=saved.size||'';
  }
  // Use the studio's local event contract. Never include queries, choices or amounts.
  if(!document.body.hasAttribute('data-preview')&&(deck||one('.reader'))){
    const track=action=>document.dispatchEvent(new CustomEvent('belin:goal',{detail:{action}}));
    track(deck?'journal_view':'article_view');
    one('#interactive')?.addEventListener('click',e=>{if(e.target.closest('button,input,select'))track('journal_tool_use')});
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');
      if(!a||a.origin!==location.origin)return;
      if(a.pathname==='/services')track('journal_service_click');
      else if(a.pathname.startsWith('/cases/'))track('journal_case_click');
      else if(a.pathname==='/'&&a.hash==='#contacts')track('journal_enquiry_click');
    });
  }
  const normalized=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
  const searchText=new Map(cards.map(a=>[a,normalized(a.textContent+' '+a.dataset.search)]));
  function filter(){
    marks();
    if(!deck)return;
    const q=new URLSearchParams(location.search);
    const group=q.get('topic')||'',library=q.has('saved'),search=q.has('q')||q.has('search');
    const words=normalized((q.get('q')||'').slice(0,120));
    const validTopic=all('.tabs-list a').some(a=>a.dataset.topic===group);
    const filtered=library||words||(validTopic&&group);
    one('.library').toggleAttribute('aria-current',library);
    form.hidden=!search;
    if(field.value!==(q.get('q')||''))field.value=(q.get('q')||'').slice(0,120);
    const box=one('.results');
    for(const a of all('.tabs-list a')){
      if(a.dataset.topic===(validTopic?group:'')&&!library&&!words){
        a.setAttribute('aria-current','true');
        if(a.offsetLeft+a.clientWidth>innerWidth||a.getBoundingClientRect().left<0)a.parentElement.scrollLeft=Math.max(0,a.offsetLeft-30);
      }else a.removeAttribute('aria-current');
    }
    let count=0;
    for(const a of cards){
      const matches=(!group||!validTopic||a.dataset.topic===group)&&(!library||saved.has(a.dataset.story))&&
        (!words||words.split(' ').every(w=>searchText.get(a).includes(w)));
      a.hidden=!matches;
      a.classList.toggle('feature',matches&&count===0);
      if(matches)count++;
    }
    const divider=one('.break');
    if(divider)divider.hidden=!!filtered;
    const empty=one('.blank');
    empty.hidden=count!==0;
    empty.querySelector('p').textContent=library?'Добавляйте статьи с помощью значка закладки. Они сохранятся в этом браузере.':cards.length?'Ничего не нашли. Попробуйте другое слово или выберите все рубрики.':'Готовим новые публикации.';
    box.hidden=!filtered;
    box.querySelector('h2').textContent=(library?'Сохранённое':words?'Результаты поиска':group)+' · '+count;
  }
  function go(url,replace=false){
    history[replace?'replaceState':'pushState'](null,'',url);
    filter();
  }
  for(const button of all('[data-save]'))button.addEventListener('click',()=>{
    const slug=button.dataset.save;
    const was=saved.has(slug);
    if(was)saved.delete(slug);else saved.add(slug);
    try{localStorage.setItem(shelf,JSON.stringify([...saved]));message(was?'Убрали из сохранённых':'Статья сохранена в этом браузере')}
    catch{message('Закладка доступна только в этой вкладке')}
    filter();
  });
  for(const button of all('[data-copy]'))button.addEventListener('click',async()=>{
    if(document.body.hasAttribute('data-preview'))return message('Ссылка появится после публикации');
    const url=one('link[rel=canonical]')?.href||location.origin+location.pathname;
    try{await navigator.clipboard.writeText(url);message('Ссылка скопирована')}
    catch{window.prompt('Скопируйте адрес статьи',url)}
  });
  if(deck){
    const tabs=one('.tabs-list'),arrow=one('.topics-arrow');
    function align(){
      arrow.hidden=tabs.scrollWidth<=tabs.clientWidth+2;
      const end=tabs.scrollLeft+tabs.clientWidth>=tabs.scrollWidth-3;
      arrow.classList.toggle('to-start',end);
      arrow.setAttribute('aria-label',end?'К первым рубрикам':'Ещё рубрики');
    }
    arrow.addEventListener('click',()=>tabs.scrollTo({left:arrow.classList.contains('to-start')?0:tabs.scrollLeft+tabs.clientWidth*.7,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
    tabs.addEventListener('scroll',align,{passive:true});addEventListener('resize',align);document.fonts?.ready.then(align);align();
    for(const a of all('.tabs-list a,.library,.search-link,[data-all]'))a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();
      const search=a.matches('.search-link');
      go(search&&!form.hidden?'/blog':a.href);
      window.scrollTo({top:0,behavior:'instant'});
      if(!form.hidden)field.focus({preventScroll:true});
    });
    function update(){
      const q=field.value;
      go(q?'/blog?'+new URLSearchParams({q}):'/blog?search=1',true);
    }
    field.addEventListener('input',update);
    form.onsubmit=e=>{e.preventDefault();update()};
    const close=()=>{go('/blog');one('.search-link').focus()};
    one('[data-close]').onclick=close;
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!form.hidden)close()});
    window.addEventListener('popstate',filter);
  }else if(one('.reader')){
    const progress=one('.progress'),parts=all('.prose>h2,#interactive'),links=all('.chapters a');
    for(const a of links)a.addEventListener('click',()=>{one('.contents').open=false});
    const sync=()=>{
      const offset=one('.mast').offsetHeight;
      const end=one('.end').getBoundingClientRect().bottom+scrollY-innerHeight;
      progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,end))+')';
      const active=parts.filter(el=>el.getBoundingClientRect().top<=offset+90).at(-1)||parts[0];
      for(const link of links){
        const current=link.hash==='#'+active?.id;
        if(current&&!link.hasAttribute('aria-current'))link.setAttribute('aria-current','location');
        else if(!current&&link.hasAttribute('aria-current'))link.removeAttribute('aria-current');
      }
    };
    addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();
  }
  addEventListener('storage',e=>{if(e.key===shelf){saved=load();filter()}});
  addEventListener('pageshow',()=>{saved=load();filter()});
  filter();if(form&&!form.hidden&&!field.value)field.focus({preventScroll:true});
})();
