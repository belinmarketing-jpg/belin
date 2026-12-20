(()=>{
 function setup(page){
 const filters=page.querySelector('.pf-filters');
 if(filters){
   const cards=[...page.querySelectorAll('.pf-card')],buttons=[...filters.querySelectorAll('[data-filter]')];
   const select=filters.elements.kind;
   const available=(card,filter,kind)=>(!filter||JSON.parse(card.dataset.category).includes(filter))&&(!kind||card.dataset.group===kind);
   let active='';
   function update(push=false){
     const u=new URL(location.href);
     if(!push){
       const f=u.searchParams.get('category'),k=u.searchParams.get('kind');
       active=buttons.some(b=>b.dataset.filter===f)?f:'';
       select.value=[...select.options].some(o=>o.value===k)?k:cards.find(c=>c.dataset.kind===k)?.dataset.group||'';
     }
     let kind=select.value;
     if(!cards.some(c=>available(c,active,kind))){
       active='';
     }
     for(const b of buttons){
       const n=cards.filter(c=>available(c,b.dataset.filter,kind)).length;
       b.querySelector('sup').textContent=n;
       b.setAttribute('aria-pressed',String(b.dataset.filter===active));
       b.hidden=!n;
     }
     let n=0;
     for(const c of cards){
       c.hidden=!available(c,active,kind);
       if(!c.hidden)n++;
     }
     page.querySelector('#pf-count').textContent='Показано проектов — '+n;
     page.querySelector('#pf-empty').hidden=!!n;
     if(push){
       for(const [key,value] of [['category',active],['kind',kind]])value?u.searchParams.set(key,value):u.searchParams.delete(key);
       history.pushState(null,'',u);
       if(!matchMedia('(prefers-reduced-motion: reduce)').matches)page.querySelector('.pf-grid').animate?.([{opacity:.55},{opacity:1}],{duration:240});
     }
     cards.forEach(c=>{const a=c.querySelector('a');const addr=new URL(a.href);addr.search=u.search;a.href=addr.href;});
   }
   for(const b of buttons)b.addEventListener('click',()=>{active=b.dataset.filter;if(!active)select.value='';update(true)});
   select.addEventListener('change',()=>update(true));
   window.addEventListener('popstate',()=>update());
   update(); filters.hidden=false;
 }
 const back=page.querySelector('.pf-return');
 if(back){const query=new URLSearchParams(location.search);for(const k of [...query.keys()])if(!['category','kind'].includes(k))query.delete(k);if(query.size)back.href='/cases?'+query;}
 const box=page.querySelector('dialog');
 if(box?.showModal){
   for(const a of page.querySelectorAll('[data-zoom]'))a.addEventListener('click',ev=>{
     if(ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
     ev.preventDefault();const img=box.querySelector('img');
     img.src=a.href;img.alt=a.querySelector('img').alt;box.querySelector('p').textContent=img.alt;
     box.showModal();
   });
   box.addEventListener('click',ev=>{if(ev.target===box)box.close()});
 }
 const options=page.querySelector('.pf-options');
 if(options){
   options.hidden=false;
   const btn=options.querySelector('button');
   btn.addEventListener('click',()=>{
     const list=page.querySelector('.pf-grid').classList.toggle('pf-list');
     btn.setAttribute('aria-pressed',String(list));
     btn.textContent=list?'Показать обложки':'Показать списком';
   });
 }
 const demo=page.querySelector('.shift-demo');
 if(!demo)return;
 const frames=JSON.parse(demo.querySelector('[data-frames]').textContent);
 const find=selector=>demo.querySelector(selector);
 const all=selector=>demo.querySelectorAll(selector);
 // Scroll only the inner reader. Scrolling every ancestor also hides the dialog's close button.
 function reveal(node){
   if(page.classList.contains('reader-content')){
     page.scrollTop+=node.getBoundingClientRect().top-page.getBoundingClientRect().top-12;
   }else node.scrollIntoView({block:'start'});
 }
 const jump=page.querySelector('[data-jump]');
 if(jump){
   jump.hidden=false;
   jump.onclick=()=>{demo.focus({preventScroll:true});reveal(demo)};
 }
 const start=Number(demo.dataset.start);
 let at=start,tone=0,reply=-1;
 let session;
 const openers=page.querySelector('.ms-opens');
 if(openers){
   const style='/assets/mindshift-cabinets.css';
   if(!document.querySelector('link[href="'+style+'"]')){
     const link=document.createElement('link');
     link.rel='stylesheet';link.href=style;document.head.append(link);
   }
   const show=async(role,fromHash=false)=>{
     const {openCabinet,createSession}=await import('/assets/mindshift-cabinets.mjs');
     if(!page.isConnected||document.querySelector('.ms-product[open]'))return;
     session??=createSession();
     openCabinet(role,frames[at],tone,session,()=>{
       if(fromHash)history.replaceState(null,'',location.pathname+location.search);
     });
   };
   function notice(){
     let msg=openers.querySelector('[role=status]');
     if(!msg){msg=document.createElement('span');msg.setAttribute('role','status');openers.append(msg)}
     msg.textContent='Не удалось открыть кабинет. Обновите страницу и попробуйте ещё раз.';
     reveal(openers);
   }
   openers.hidden=false;
   for(const link of page.querySelectorAll('[data-prototype]')){
     link.addEventListener('click',ev=>{
       if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
       ev.preventDefault();show(link.dataset.prototype).catch(notice);
     });
   }
   if(page.id==='portfolio'&&['#worker','#lead'].includes(location.hash)){
     show(location.hash.slice(1),true).catch(notice);
   }
 }
 function mark(attr,choice,root=demo){
   for(const button of root.querySelectorAll('[data-'+attr+']')){
     button.setAttribute('aria-pressed',String(button.dataset[attr]===String(choice)));
   }
 }
 function showTab(card,which){
   mark('tab',which,card);
   for(const panel of card.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==which;
 }
 function showRole(role){
   mark('cabinet',role);
   find('.ms-roles').dataset.show=role;
 }
 function showDialog(){
   const frame=frames[at];
   mark('tone',tone);mark('reply',reply);
   find('[data-quote]').textContent='«'+frame.lines[tone]+'»';
   for(const button of all('[data-reply]'))button.textContent=frame.replies[button.dataset.reply][0];
   const follow=find('[data-follow]');
   follow.textContent=frame.replies[reply]?.[1]||'';
   follow.parentElement.hidden=reply===-1;
 }
 function showHour(index){
   at=index;reply=-1;
   const frame=frames[at];
   mark('at',at);
   for(const node of all('[data-value]'))node.textContent=frame.values[node.dataset.value];
   find('[data-next]').textContent=at===frames.length-1?'Вернуться к началу смены ↺':frames[at+1].values.hour+' · Следующий час →';
   find('[data-status]').textContent=frame.range+'. За час '+frame.values.percent+', с начала смены '+frame.values.personal+', бригада '+frame.values.team+'.';
   showDialog();
 }
 demo.addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const d=button.dataset;
   if(d.at!==undefined)showHour(Number(d.at));
   else if(d.tab!==undefined)showTab(button.closest('[data-role]'),d.tab);
   else if(d.cabinet)showRole(d.cabinet);
   else if(d.tone!==undefined){tone=Number(d.tone);reply=-1;showDialog()}
   else if(d.reply!==undefined){reply=Number(d.reply);showDialog()}
   else if('next' in d){
     showHour((at+1)%frames.length);
     reveal(find('.ms-chat'));
   }else if('reset' in d){
     tone=0;session=undefined;showRole('worker');
     for(const card of all('[data-role]'))showTab(card,'0');
     find('details').open=false;
     showHour(start);
   }
 });

}
 const current=document.querySelector('#portfolio');
 if(current)setup(current);
 if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
 document.addEventListener('click',async e=>{
   const a=e.target.closest('.pf-card a, .work-link');
   if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0||a.origin!==location.origin||!/^\/cases\/[a-z0-9-]+$/.test(a.pathname))return;
   e.preventDefault();
   const box=document.createElement('dialog');box.className='case-reader';box.setAttribute('aria-label','Просмотр проекта');
   box.innerHTML='<div class="reader-head"><a target="_blank" rel="noopener">Открыть на отдельной странице ↗</a><button type="button" aria-label="Закрыть кейс" autofocus>×</button></div><div class="reader-content" tabindex="0" aria-busy="true">Загружаем кейс…</div>';
   const panel=box.querySelector('.reader-content'),abort=new AbortController();
   box.querySelector('a').href=a.href;
   document.body.append(box);box.showModal();
   box.querySelector('button').onclick=()=>box.close();
   box.addEventListener('click',event=>{if(event.target===box||event.target.closest('a[href^="/#"]'))box.close()});
   box.addEventListener('close',()=>{abort.abort();box.remove();a.focus({preventScroll:true})},{once:true});
   const timer=setTimeout(()=>abort.abort(),12000);
   try{
    const response=await fetch(a.href,{signal:abort.signal,redirect:'error'});
    if(!response.ok)throw Error();
    const doc=new DOMParser().parseFromString(await response.text(),'text/html');
    const article=doc.querySelector('#portfolio .pf-story');
    if(!article)throw Error();
    if(!box.open)return;
    article.querySelector('.pf-return')?.remove();
    const h=article.querySelector('h1'),title=h?.textContent;
    if(h){const h2=document.createElement('h2');h2.textContent=title;h2.className='case-title';h.replaceWith(h2)}
    box.setAttribute('aria-label',title||'Кейс');
    document.dispatchEvent(new CustomEvent('belin:case',{detail:a.pathname}));
    panel.replaceChildren(article,...doc.querySelectorAll('.pf-lightbox,.pf-invite'));
    panel.removeAttribute('aria-busy');setup(panel);
   }catch{if(box.open)location.assign(a.href)}
   finally{clearTimeout(timer)}
 });
})();
