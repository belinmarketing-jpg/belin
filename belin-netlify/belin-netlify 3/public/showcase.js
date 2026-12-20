import {offerData,comparisonHTML,planCards} from './assets/service-comparison.mjs';
import {serviceDisplay} from './assets/service-display.mjs';
import {mergeTemplates,escapeHTML as esc,safeURL,enquiryURL} from './assets/storefront.mjs';
const get=id=>document.getElementById(id);
const service=!!get('catalog-grid');
const grid=get(service?'catalog-grid':'template-grid');
const search=get(service?'catalog-search':'template-search');
const tabs=get(service?'catalog-tabs':'template-filters');
const count=get(service?'catalog-count':'template-count');
const more=get('catalog-more');
const query=new URLSearchParams(location.search);
const text=(el,selector)=>el.querySelector(selector)?.textContent.trim();
const fallback=[...grid.children].map(el=>service?
 {id:Number(el.dataset.serviceId),price_note:el.dataset.note,category:text(el,'.catalog-card-top span'),title:text(el,'h3'),description:text(el,'p'),price:text(el,'strong')}:
 {category:text(el,'small'),title:text(el,'h2'),description:text(el,'p'),price:text(el,'.template-price'),image:el.querySelector('img')?.getAttribute('src'),details_url:el.querySelector('[data-template-details]')?.getAttribute('href'),demo_url:el.querySelector('[target=_blank]')?.getAttribute('href')});
let rows=service?fallback:mergeTemplates(fallback), category=query.get('category')||'',limit=12, offline=false;
search.value=query.get('q')||'';
function product(x) {
 const details=safeURL(x.details_url),demo=safeURL(x.demo_url),src=safeURL(x.preview_base?x.preview_base+'desktop.webp':x.image);
 const img=src?`<img src="${esc(src)}" width="1000" height="650" alt="${esc(x.title)}" loading="lazy">`:'';
 return `<article class="template-card"><div class="template-preview">${details?`<a data-template-details href="${esc(details)}" aria-label="Открыть шаблон ${esc(x.title)}">${img}</a>`:img}</div><div class="template-body"><small>${esc(x.category)}</small><h2>${esc(x.title)}</h2><p>${esc(x.description)}</p><div class="template-price">${esc(x.price||'По запросу')}</div><div class="template-actions">
 ${details&&details!==demo?`<a data-template-details href="${esc(details)}">Подробнее</a>`:''}
 ${demo?`<a href="${esc(demo)}" target="_blank" rel="noopener noreferrer">Открыть демо ↗</a>`:''}<a class="buy" href="${esc(enquiryURL('template',x.title))}">Заказать ↗</a></div></div></article>`;
}
const plans=get('solutions');
let offers=offerData([]);
function compare(){
 if(!service || !plans)return;
 offers=offerData(rows);
 const selected=new URLSearchParams(location.search).get('compare');
 const oldFocus=plans.contains(document.activeElement)?document.activeElement?.dataset.compare:null;
 plans.innerHTML=comparisonHTML(offers,selected);
 plans.hidden=!plans.innerHTML;
 const tabs=plans.querySelector('.plan-tabs');
 if(tabs)tabs.hidden=false;
 const brandLink=document.querySelector('[data-plans-link="brand"]');
 if(brandLink)brandLink.hidden=!plans.querySelector('[data-compare="brand"]');
 const jump=document.querySelector('.price-jumps a[href="#solutions"]');
 if(jump)jump.hidden=plans.hidden;
 if(oldFocus)plans.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 const gain=document.querySelector('[data-brand-saving]');
 gain.textContent=offers.notes.get(44)?.value||'';
 gain.hidden=!gain.textContent;
}
function choosePlan(key){
 const cards=planCards(offers,key);
 if(!cards)return false;
 const url=new URL(location.href);
 url.searchParams.set('compare',key);
 url.hash='solutions';
 history.replaceState(null,'',url);
 for(const b of plans.querySelectorAll('[data-compare]'))b.setAttribute('aria-pressed',String(b.dataset.compare===key));
 get('plan-list').innerHTML=cards;
 return true;
}
plans?.addEventListener('click',event=>{
 const tab=event.target.closest('button[data-compare]');
 if(tab)choosePlan(tab.dataset.compare);
});
for (const link of document.querySelectorAll('[data-plans-link]'))link.addEventListener('click',event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!choosePlan(link.dataset.plansLink))return;
 event.preventDefault();
 plans.scrollIntoView();
 plans.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
});
const saving=x=>{
 const note=offers.notes.get(x.id);
 return note?'<b class="rate-gain">'+esc(note.value)+'</b>':'';
};
const row=x=>`<details class="rate"><summary><small>${esc(x.category)}</small><strong>${esc(x.title)}</strong><span>${esc(x.price||'По запросу')}${saving(x)}</span><i></i></summary><div><p>${esc(x.description||'Согласуем состав работ до старта.')}</p>${x.price_note?'<p>'+esc(x.price_note)+'</p>':''}<a class="stroke" href="${esc(enquiryURL('service',x.title))}">Обсудить услугу ↗</a></div></details>`;
function render(reset=true){
 if(reset)limit=12;
 if(!service)tabs.closest('.shop-tools').hidden=rows.length<6&&!search.value&&!category;
 if(service){
  const prices=new Map(rows.map(x=>[x.title,x.price]));
  for(const node of document.querySelectorAll('#direction-grid [data-price]')){
    const name=node.previousElementSibling.textContent;
    node.textContent=prices.get(name)||'По запросу';
  }
 }
 const q=search.value.toLocaleLowerCase('ru').trim();
 const groups=['',...new Set(rows.map(x=>x.category||'Другое'))];
 if(!groups.includes(category))category='';
 if(tabs.children.length!==groups.length||groups.some((g,i)=>tabs.children[i]?.dataset.cat!==g)){
   tabs.innerHTML=groups.map(c=>`<button type="button" aria-pressed="false" data-cat="${esc(c)}">${esc(c||'Все')}</button>`).join('');
 }
 for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.cat===category));
 const total=get('direction-count');if(total)total.textContent=String(rows.length);
 const matches=rows.filter(x=>(!category||(x.category||'Другое')===category)&&(!q||[x.title,x.category,x.description].join(' ').toLocaleLowerCase('ru').includes(q)));
 // A title match should always precede incidental mentions in descriptions.
 const byName=x=>x.title.toLocaleLowerCase('ru').includes(q);
 const results=q?[...matches.filter(byName),...matches.filter(x=>!byName(x))]:matches;
 count.textContent=(offline?'Показана последняя сохранённая версия. ':'')+(service?'Найдено услуг: '+results.length:(!results.length||q||category?'Найдено сайтов: '+results.length:''));
 const shown=service?results.slice(0,limit):results;
 if(more)more.hidden=shown.length>=results.length;
 grid.innerHTML=shown.map(service?row:product).join('')||'<div class="empty"><h3>Ничего не нашли</h3><p>Попробуйте сократить запрос или выберите другое направление.</p><button class="stroke" type="button">Сбросить фильтры</button></div>';
}
function change(){
 const url=new URL(location.href);
 for(const [key,value] of [['category',category],['q',search.value]])value?url.searchParams.set(key,value):url.searchParams.delete(key);
 history.replaceState(null,'',url);
 render();
}
grid.addEventListener('click',e=>{if(e.target.closest('.empty button')){category='';search.value='';change();search.focus()}});
search.addEventListener('input',change);
tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(b){category=b.dataset.cat;change()}});
more?.addEventListener('click',()=>{const n=limit;limit+=12;render(false);grid.children[n]?.querySelector('summary')?.focus({preventScroll:true})});
compare();
render();
window.BELIN_PUBLIC_DATA.then(data=>{
 const list=data[service?'services':'templates'];
 if(!Array.isArray(list))throw Error();
 const live=list.filter(x=>x.published!==false);
 rows=service?live.map(serviceDisplay):mergeTemplates(live);
 compare();
 const expanded=[...grid.querySelectorAll('details[open] strong')].map(e=>e.textContent);
 render(false);
 for(const d of grid.querySelectorAll('details'))if(expanded.includes(text(d,'strong')))d.open=true;
}).catch(()=>{offline=true;render(false)});
