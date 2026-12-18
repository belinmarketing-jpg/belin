(()=>{
 function setup(page){
 const filters=page.querySelector('.pf-filters');
 if(filters){
   const cards=[...page.querySelectorAll('.pf-card')],buttons=[...filters.querySelectorAll('[data-filter]')];
   const select=filters.elements.kind;
   const available=(card,filter,kind)=>(!filter||JSON.parse(card.dataset.category).includes(filter))&&(!kind||card.dataset.kind===kind);
   let active='';
   function update(push=false){
     const u=new URL(location.href);
     if(!push){
       const f=u.searchParams.get('category'),k=u.searchParams.get('kind');
       active=buttons.some(b=>b.dataset.filter===f)?f:'';
       select.value=[...select.options].some(o=>o.value===k)?k:'';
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
 const picker=demo.querySelector('select'),advance=demo.querySelector('[data-advance]');
 const state=[0,0,0],labels=['Ожидает','В работе','Готово'];
 function render(){
  const index=picker.selectedIndex,stage=state[index],count=state.filter(x=>x===2).length;
  demo.querySelector('[data-place]').textContent='Зона '+'АБВ'[index]+' · '+labels[stage];
  advance.textContent=['Начать работу','Завершить','Выбрать следующее'][stage];advance.disabled=count===3;
  if(advance.disabled)advance.textContent='Смена завершена';
  demo.querySelector('progress').value=count;
  demo.querySelector('[data-total]').textContent='Готово '+count+' из 3';
  const list=demo.querySelector('ul');
  list.replaceChildren(...state.map((n,i)=>{
   const li=document.createElement('li'),b=document.createElement('b');
   li.classList.toggle('current',i===index);b.textContent=labels[n];li.append(picker.options[i].text,b);return li
  }));
 }
 picker.onchange=render;
 advance.onclick=()=>{const i=picker.selectedIndex;if(state[i]===2)picker.selectedIndex=state.findIndex(n=>n<2);else state[i]++;render()};
 demo.querySelector('[data-reset]').onclick=()=>{state.fill(0);picker.selectedIndex=0;render()};
 render();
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
    panel.replaceChildren(article,...doc.querySelectorAll('.pf-lightbox,.pf-invite'));
    panel.removeAttribute('aria-busy');setup(panel);
   }catch{if(box.open)location.assign(a.href)}
   finally{clearTimeout(timer)}
 });
})();
