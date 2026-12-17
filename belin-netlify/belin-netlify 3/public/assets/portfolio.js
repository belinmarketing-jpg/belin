(()=>{
 const page=document.querySelector('#portfolio');
 const filters=page.querySelector('.pf-filters');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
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
       if(!reduced)page.querySelector('.pf-grid').animate?.([{opacity:.55},{opacity:1}],{duration:240});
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
 if('IntersectionObserver' in window&&!reduced){
   const observer=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting){e.target.classList.add('pf-seen');observer.unobserve(e.target)}
   },{rootMargin:'0px 0px 24px'});
   page.querySelectorAll('.pf-card,.pf-body>section,.pf-next,.pf-invite').forEach(el=>{
     if(el.getBoundingClientRect().top>innerHeight)observer.observe(el);
   });
 }
})();
