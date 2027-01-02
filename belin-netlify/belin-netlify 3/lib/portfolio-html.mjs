import {shiftDemo} from './shift-demo.mjs';
import {workArt,dimensions} from '../public/assets/work-art.mjs';
import {header,footer} from './chrome.mjs';
const root='https://belin.su', logo='/assets/belin-logo-dark.svg';
const esc=v=>String(v??'').replace(/[<>"'&]/g,s=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[s]));
const arrow='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M5 5h14v14"/></svg>';
const chevron='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 6 5 5 5-5"/></svg>';
const tags=c=>`<ul class="pf-tags">${c.tags.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
const media=(src,alt,first=false,cls='')=>src?`<img class="${cls}" src="${esc(src)}"${dimensions(src)} alt="${esc(alt)}" ${first?'loading="eager"':'loading="lazy"'} decoding="async">`:'';
const path=c=>'/cases/'+c.slug;
const absolute=s=>new URL(s||logo,root).href;
const count=n=>n+' '+(n%100>=11&&n%100<=14?'проектов':n%10===1?'проект':n%10>=2&&n%10<=4?'проекта':'проектов');
function visual(c,first=false){
  if(c.theme==='paths'&&!c.cover){
    const [a,b,d,e,f,g]=(c.alt||'').split('|').map(v=>esc(v.trim()));
    return '<div class="pf-paths" role="img" aria-label="Иллюстрация двух маршрутов в кабинете"><div><small>01 / '+(a||'Роль')+'</small><strong>'+(b||'Обзор')+'</strong><span>'+(d||'Детали')+'</span></div><svg aria-hidden="true" viewBox="0 0 320 400"><defs><g id="crate"><path fill="#fff" d="M0 0l82 -44 82 44-82 44z"/><path fill="#709bff" d="M0 0v80l82 44V44z"/><path fill="#1942de" d="M164 0v80l-82 44V44z"/><path stroke="#0055ff" stroke-width="16" d="M44 -23l82 44v29" fill="none"/></g></defs><use href="#crate" x="22" y="188"/><use href="#crate" x="134" y="236"/><use href="#crate" x="96" y="87"/></svg><div><small>02 / '+(e||'Роль')+'</small><strong>'+(f||'Обзор')+'</strong><span>'+(g||'Детали')+'</span></div></div>';
  }
  const pair=c.mobile&&c.cover;
  const device=(name,file,alt)=>`<span class="pf-${name}">${media(file,alt,first,'pf-display')}${media('/assets/cases/'+name+'-frame.webp','',first,'pf-frame')}</span>`;
  return `<div class="pf-scene pf-${esc(c.theme)} ${pair?'pf-pair':'pf-art'}">
    ${pair?`<div class="pf-devices">${device('imac',c.cover,c.alt)}${device('iphone',c.mobile,'Мобильная версия '+c.client)}</div>`:media(c.cover,c.alt,first,'pf-poster')}
  </div>`;
}
const call=c=>`<section class="pf-invite"><div><p class="pf-label">BELIN / Обсудить проект</p><h2>Что вы хотите<br>запустить?</h2></div>
  <div><p>Расскажите о задаче и покажите, что уже есть. Вместе определим первый шаг.</p><a class="pf-action" href="${c?esc('/?'+new URLSearchParams({reference:c.slug})+'#contacts'):'/#contacts'}">${c?'Обсудить похожий проект':'Обсудить проект'} ${arrow}</a></div></section>`;
function group(c){
 if(c.slug==='warehouse-saas')return 'Закрытые проекты';
 if(['clean','sloy','rosa','belin-platform','belin-ai-free-search'].includes(c.slug)||c.kind==='Продукт студии')return 'Продукты студии';
 if(c.kind==='Запуск')return 'Клиентские проекты';
 if(['Прототип','Концепт','Шрифтовой эксперимент'].includes(c.kind))return 'Концепции и эксперименты';
 return c.kind;
}
function card(c,i){
  return `<article class="pf-card" data-category="${esc(JSON.stringify(c.categories))}" data-kind="${esc(c.kind)}" data-group="${esc(group(c))}">
   <a href="${esc(path(c))}" aria-label="Открыть кейс ${esc(c.client)} — ${esc(c.title)}">
    <div class="pf-picture">${workArt(c,i<2)}<span class="pf-chip">${esc(c.kind)}</span><span class="pf-arrow">${arrow}</span></div>
    <div class="pf-cardline"><h2>${esc(c.client)}</h2><span>${esc(c.categories[0])}</span></div>
    <p class="pf-deck">${esc(c.title)}</p>
   </a></article>`;
}
function index(items){
 const groups=[...new Set(items.map(group))];
 const categories=[...new Set(items.flatMap(c=>c.categories))];
 return `<div class="pf-intro"><div><p class="pf-label">BELIN / Портфолио</p><h1>Кейсы</h1></div>
  <p>Разбираем, как покупатель находит нужную деталь, заказчик рассчитывает уборку, а бригадир видит результат смены.</p></div>
  <form class="pf-filters" aria-label="Фильтры портфолио" hidden>
    <div role="group" aria-label="Направление работы">${['',...categories].map(c=>`<button type="button" aria-pressed="${!c}" data-filter="${esc(c)}">${esc(c||'Все проекты')}<sup>${c?items.filter(x=>x.categories.includes(c)).length:items.length}</sup></button>`).join('')}</div>
    <label class="pf-select"><span class="pf-sr">Формат проекта</span><select name="kind"><option value="">Все форматы</option>${groups.map(t=>`<option>${esc(t)}</option>`).join('')}</select>${chevron}</label>
  </form>
  <div class="pf-options" hidden><button type="button" aria-pressed="false">Показать списком</button></div><span class="pf-sr" role="status" id="pf-count">${count(items.length)}</span>
  <div class="pf-grid">${items.map(card).join('')}</div><p id="pf-empty" ${items.length?'hidden':''}>Пока нет опубликованных проектов.</p>`;
}
function figure(b){
  if(!b.src)return '';
  return `<figure><a href="${esc(b.src)}" data-zoom aria-label="Увеличить. ${esc(b.alt)}">${media(b.src,b.alt)}<span aria-hidden="true">+</span></a><figcaption>${esc(b.alt)}</figcaption></figure>`;
}
function block(b){
  const title=b.title?`<h2>${esc(b.title)}</h2>`:'';
  switch(b.type){
    case 'text': case 'result':return `<section class="pf-row pf-${b.type}">${title}<p>${esc(b.body)}</p></section>`;
    case 'image':return `<section class="pf-gallery">${title}${figure(b)}</section>`;
    case 'gallery':return `<section class="pf-gallery">${title}<div class="pf-group" data-size="${b.items.length}">${b.items.map(figure).join('')}</div></section>`;
    case 'steps':return `<section class="pf-timeline">${title}<ol>${b.body.split('\n').filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section>`;
    case 'metric':return `<div class="pf-metric"><strong>${esc(b.value)}</strong><p>${esc(b.title)}</p></div>`;
    case 'video':return `<section class="pf-gallery">${title}<video controls playsinline preload="none" aria-label="${esc(b.alt)}" ${b.poster?'poster="'+esc(b.poster)+'"':''} src="${esc(b.src)}"></video><p>${esc(b.alt)}</p></section>`;
    case 'link':return `<a class="pf-link" href="${esc(b.src)}" target="_blank" rel="noopener noreferrer">${esc(b.title)} ${arrow}</a>`;
    default:return '';
  }
}
const cabinets=`<div class="ms-opens" hidden>
      <a href="/cases/warehouse-saas#worker" data-prototype="worker" aria-haspopup="dialog">Кабинет кладовщика ${arrow}</a>
      <a href="/cases/warehouse-saas#lead" data-prototype="lead" aria-haspopup="dialog">Кабинет бригадира ${arrow}</a></div>`;
const linksByProject=new Map([
 ['inzheks',['Интернет-магазин на WordPress и WooCommerce','Состав работ и стоимость магазина',null,null,'/services/ecommerce']],
 ['people',['Логотип и фирменный стиль','Сравнить пакеты брендинга',null,'brand']],
 ['warehouse-saas',['Веб-сервис с личными кабинетами','Условия индивидуальной разработки','CUSTOM']],
 ['tehsnabstroy',['Сайт поставщика','Сравнить варианты корпоративного сайта',null,'sites']],
 ['kadro',['Сайт для агентства','Сравнить варианты лендинга',null,'tilda']],
 ['kris-clean',['Сайт клининговой компании','Посмотреть готовый сайт Clean',null,null,'/templates/clean/']],
 ['clean',['Готовый сайт с калькулятором','Стоимость запуска и сопровождения Clean',null,null,'/templates/clean/']],
 ['rosa',['Интернет-магазин для цветочной студии','Посмотреть шаблон и демонстрацию','РОСА',null,'/templates?q=РОСА#template-catalog']],
 ['sloy',['Сайт мебельной мастерской','Посмотреть шаблон и демонстрацию','СЛОЙ',null,'/templates?q=СЛОЙ#template-catalog']],
 ['belin-platform',['Готовые сайты','Сравнить шаблоны для разных задач',null,null,'/templates']]
]);
function projectService(slug){
 const info=linksByProject.get(slug);
 if(!info)return '';
 const [label,action,q,compare,target]=info;
 const url=target||(compare?'/services?compare='+compare+'#solutions':'/services?'+new URLSearchParams({q})+'#catalog');
 return '<aside class="pf-related" aria-label="Связанная услуга"><span>'+esc(label)+'</span><a class="pf-link" href="'+esc(url)+'">'+esc(action)+' '+arrow+'</a></aside>';
}
function story(c,next){
  return `<article class="pf-story"><a class="pf-return" href="/cases">${arrow} Все кейсы</a>
    <div class="pf-heading"><div><p class="pf-label">${esc(c.kind)} / ${esc(c.categories.join(' · '))}</p><h1>${esc(c.client||c.title)}</h1>${c.slug==='warehouse-saas'?cabinets:''}</div>
    <div><p class="pf-sub">${esc(c.title)}</p><p>${esc(c.summary)}</p>${c.slug==='warehouse-saas'?'<button type="button" class="ms-jump" data-jump hidden>Попробовать смену ↓</button>':''}</div></div>
    ${tags(c)}${c.mobile||!c.cover?visual(c,true):workArt(c,true)}
    ${c.theme==='tss'?'<p class="pf-note">На мониторе — архив 2025 года. На телефоне — отдельная концепция обновления.</p>':''}
    <div class="pf-body">${c.blocks.map((b,i)=>block(b)+(i===0&&c.slug==='warehouse-saas'?shiftDemo:'')).join('')}
    ${c.result||c.url?`<section class="pf-row pf-final"><h2>Результат</h2><div><p>${esc(c.result)}</p>${c.url?`<a class="pf-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${c.kind==='Демо'?'Открыть демо':'Перейти на сайт'} ${arrow}</a>`:''}</div></section>`:''}</div>
    ${projectService(c.slug)}
    </article>
    ${next?`<a class="pf-next" href="${esc(path(next))}"><div><p class="pf-label">Следующий проект</p><h2>${esc(next.client)} ${arrow}</h2><p>${esc(next.title)}</p></div>${workArt(next)}</a>`:''}
    <dialog class="pf-lightbox" aria-label="Просмотр изображения"><form method="dialog"><button aria-label="Закрыть" autofocus>×</button></form><img alt=""><p></p></dialog>`;
}
export function html(items,slug='',preview){
 const c=preview||items.find(item=>item.slug===slug);
 const missing=!!slug&&!c;
 const next=!preview&&c&&items.length>1?items[(items.indexOf(c)+1)%items.length]:null;
 const title=missing?'Кейс не найден | BELIN':c?(c.seoTitle||c.client+' — '+c.title+' | BELIN'):'Кейсы BELIN — сайты, фирменный стиль и цифровые продукты';
 const description=c?c.seoDescription||c.summary:'Портфолио студии BELIN. Задачи клиентов, этапы проектирования, примеры интерфейсов, айдентика и готовые решения.';
 const canonical=root+(c?path(c):'/cases');
 const picture=absolute(c?.ogImage||c?.cover||items[0]?.cover||'/assets/belin-chrome-hero.webp');
 const organization={'@type':'Organization','@id':root+'/#organization',name:'BELIN',url:root,logo:root+logo};
 const crumbs=[['BELIN','/'],['Кейсы','/cases'],...(c?[[c.client||c.title,path(c)]]:[])];
 const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:root+url}))};
 const schema={'@context':'https://schema.org',name:title,description,url:canonical,image:picture,
   ...(c?{'@type':'CreativeWork',creator:organization,keywords:[...c.categories,...c.tags].join(', ')}:
   {'@type':'CollectionPage',publisher:organization,mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.client,url:root+path(item)}))}})};
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc(title)}</title><meta name="description" content="${esc(description)}">
 ${preview||missing?'<meta name="robots" content="noindex,nofollow">':`<link rel="canonical" href="${esc(canonical)}">
 <meta property="og:type" content="${c?'article':'website'}"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="BELIN">
 <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">
 <meta property="og:image" content="${esc(picture)}"><meta property="og:image:alt" content="${esc(c?.alt||title)}"><meta name="twitter:card" content="summary_large_image">
 <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
 <script type="application/ld+json">${JSON.stringify(breadcrumb).replaceAll('<','\\u003c')}</script>`}
 <link rel="icon" href="/favicon.svg" type="image/svg+xml">
 <link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="/assets/studio.css"><link rel="stylesheet" href="/assets/work-art.css">
 <link rel="stylesheet" href="/assets/portfolio.css"></head><body class="creative">
 <a class="pf-skip" href="#portfolio">К содержанию</a>
 ${header}
 <main id="portfolio" class="cr-wrap">${missing?'<div class="pf-error"><h1>Кейс не найден</h1><a href="/cases" class="pf-link">Вернуться к проектам</a></div>':c?story(c,next):index(items)}${call(c)}</main>
 ${footer}
 ${preview?'':'<script src="/assets/public-data.js" defer></script><script src="/site-shell.js" defer></script><script src="/assets/portfolio.js" defer></script>'}
 </body></html>`;
}
export function sitemap(items,articles=[]){
  const urls=['/','/studio','/services','/services/ecommerce','/templates','/templates/clean/','/templates/proem/','/templates/hod/','/templates/krug/','/templates/mimoza/','/templates/dubl/','/templates/bort/','/templates/ritm/','/templates/smena/','/templates/kontur/','/templates/krut/','/templates/zheltok/','/templates/potok/','/templates/faza/','/templates/luch/','/templates/takt/','/cases',...items.map(path),'/blog',...articles.map(a=>'/blog/'+a.slug)];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+esc(root+u)+'</loc></url>').join('\n')+'\n</urlset>';
}
