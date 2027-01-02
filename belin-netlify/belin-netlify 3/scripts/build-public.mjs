import sharp from 'sharp';
import {featuredTemplates} from '../public/assets/storefront.mjs';
import {render as renderTakt,defaults as taktDefaults} from '../public/assets/takt.mjs';
import {render as renderLuch,defaults as luchDefaults} from '../public/assets/luch.mjs';
import {render as renderFaza,defaults as fazaDefaults} from '../public/assets/faza.mjs';
import {render as renderPotok,defaults as potokDefaults} from '../public/assets/potok.mjs';
import {render as renderZheltok,defaults as zheltokDefaults} from '../public/assets/zheltok.mjs';
import {render as renderKrut,defaults as krutDefaults} from '../public/assets/krut.mjs';
import {render as renderKontur,defaults as konturDefaults} from '../public/assets/kontur.mjs';
import {render as renderSmena,defaults as smenaDefaults} from '../public/assets/smena.mjs';
import {render as renderRitm,defaults as ritmDefaults} from '../public/assets/ritm.mjs';
import {render as renderBort,defaults as bortDefaults} from '../public/assets/bort.mjs';
import {render as renderDubl,defaults as dublDefaults} from '../public/assets/dubl.mjs';
import {buildRosa} from './build-rosa.mjs';
import {renderClean,demoClean} from '../public/assets/clean.mjs';
import {render as renderMimoza, defaults as mimozaDefaults} from '../public/assets/mimoza.mjs';
import {render as renderKrug, defaults as krugDefaults} from '../public/assets/krug.mjs';
import {render as renderHod, defaults as hodDefaults} from '../public/assets/hod.mjs';
import {render as renderProem,defaults as proemDefaults} from '../public/assets/proem.mjs';
import {measureAssets} from './measure-assets.mjs';
import {offerData,comparisonHTML} from '../public/assets/service-comparison.mjs';
import {serviceDisplay} from '../public/assets/service-display.mjs';
import {ecommerce,ecommerceMeta} from '../lib/ecommerce.mjs';
import {shopPath,shopName,isShop} from '../public/assets/shop-estimate.mjs';
import {studio} from '../lib/studio.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import {escapeHTML as esc,mergeTemplates,enquiryURL,templateCard,safeURL} from '../public/assets/storefront.mjs';

const root=new URL('../',import.meta.url), file=p=>new URL(p,root);
let catalog=JSON.parse(await readFile(file('data/public-catalog.json'),'utf8'));
// Refresh public catalog on hosted builds. Keep the reviewed fallback if an upstream outage occurs.
if(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.SUPABASE_ANON_KEY){
 try{const {handler}=await import('../netlify/functions/api.mjs');const r=await handler({httpMethod:'GET',path:'/api/public',headers:{}});if(r.statusCode!==200)throw Error('Catalog unavailable');const d=JSON.parse(r.body);catalog={services:d.services.filter(x=>x.published!==false),templates:d.templates.filter(x=>x.published!==false)};console.log('Public catalog refreshed');}
 catch{console.warn('Using reviewed public catalog fallback');}
}
const services=catalog.services.map(serviceDisplay),templates=mergeTemplates(catalog.templates);
// Only resize bundled, local screenshots. Leave CMS image URLs untouched.
for(const {preview_base:base} of featuredTemplates){
 if(!base||!/^\/assets\/[a-z0-9-]+-preview-$/.test(base))continue;
 const full=await readFile(file('public'+base+'desktop.webp'));
 await writeFile(file('public'+base+'card.webp'),await sharp(full).resize(720).webp({quality:79}).toBuffer());
}
const offers=offerData(services);
const shop=ecommerce(services,await readFile(file('public/index.html'),'utf8'));
await mkdir(file('public/services/'),{recursive:true});
const measured=await measureAssets(shop);
// Keep the old public feed URL, without the blanket markdown in the legacy export.
const items=services.map(({id,category,title:name,price,description})=>({id,category,name,price,description}));
await writeFile(file('public/catalog.json'),JSON.stringify({discount:0,items,source:'https://belin.su/services'},null,2)+'\n');
await mkdir(file('public/assets/optimized'),{recursive:true});
const styles={studio:['assets/fonts/onest.css','assets/studio.css','assets/team.css'],home:['assets/fonts/onest.css','assets/studio.css','assets/work-art.css','assets/portfolio.css','assets/home.css'],catalog:['assets/fonts/onest.css','assets/studio.css','assets/market.css']};const css={};
styles.ecommerce=['assets/fonts/onest.css','assets/studio.css','assets/home.css','assets/ecommerce.css'];
styles.services=[...styles.catalog,'assets/plans.css'];
for(const [key,paths] of Object.entries(styles)){const source=(await Promise.all(paths.map(p=>readFile(file('public/'+p),'utf8')))).join('\n');const r=await build({stdin:{contents:source,resolveDir:file('public/').pathname,loader:'css'},bundle:true,external:['/assets/*','/templates/*'],minify:true,write:false,logLevel:'silent'});const buf=r.outputFiles[0].contents;const hash=createHash('sha256').update(buf).digest('hex').slice(0,12);css[key]='/assets/optimized/'+key+'-'+hash+'.css';await writeFile(file('public'+css[key]),buf);}
const origin='https://belin.su',organization={'@type':'Organization','@id':origin+'/#organization',name:'BELIN',url:origin+'/',logo:origin+'/assets/belin-logo-dark.svg',email:'belin@belin.su',telephone:'+79000758850'};
for(const [key,render,defaults] of [['proem',renderProem,proemDefaults],['hod',renderHod,hodDefaults],['krug',renderKrug,krugDefaults],['mimoza',renderMimoza,mimozaDefaults],['dubl',renderDubl,dublDefaults],['bort',renderBort,bortDefaults],['ritm',renderRitm,ritmDefaults],['smena',renderSmena,smenaDefaults],['kontur',renderKontur,konturDefaults],['krut',renderKrut,krutDefaults],['zheltok',renderZheltok,zheltokDefaults],['potok',renderPotok,potokDefaults],['faza',renderFaza,fazaDefaults],['luch',renderLuch,luchDefaults],['takt',renderTakt,taktDefaults]]){
  const dir='public/templates/'+key+'/demo/';
  await mkdir(file(dir),{recursive:true});
  await writeFile(file(dir+'index.html'),render(defaults,{demo:true}));
}
await buildRosa();
await writeFile(file('public/templates/clean/demo/index.html'),renderClean(demoClean,{preview:true,demo:true}));
const pages=[
 ['templates/ritm/index.html','/templates/ritm/','Ритм — сайт фитнес-студии с подбором абонемента | BELIN','Шаблон сайта студии сайкла за 7 000 ₽. Посетитель планирует тренировки на четыре недели и сравнивает абонементы. Время и цены меняются в редакторе.','catalog'],
 ['templates/smena/index.html','/templates/smena/','Смена — сайт аренды инструмента с расчётом залога | BELIN','Шаблон сайта проката инструмента за 7 000 ₽. Расчёт аренды по суткам, скидки и возвратного залога. Фотографии и ставки меняются в редакторе.','catalog'],
 ['templates/kontur/index.html','/templates/kontur/','Контур — сайт строительной компании с расчётом сметы | BELIN','Шаблон сайта для строительства каркасных домов за 7 000 ₽. Сравнение двух комплектаций, расчёт террасы и доставки. Настройте ставки в редакторе.','catalog'],
 ['templates/krut/index.html','/templates/krut/','Крут — сайт пиццерии с корзиной и расчётом доставки | BELIN','Шаблон сайта пиццерии за 12 000 ₽. Покупатели собирают пиццу из половин и рассчитывают доставку. Владелец меняет меню, районы и цены.','catalog'],
 ['templates/zheltok/index.html','/templates/zheltok/','Желток — готовый сайт кафе с электронным меню | BELIN','Шаблон сайта кафе за 7 000 ₽. Гости выбирают блюда и делят счёт на компанию. Владелец меняет меню, состав, цены и обложку в редакторе.','catalog'],
 ['templates/potok/index.html','/templates/potok/','Поток — шаблон сайта сантехника с расчётом цены и времени | BELIN','Готовый сайт сантехника за 7 000 ₽. Планировщик учитывает демонтаж и время визита. Настройте услуги, цены, длительность работ и контакты в кабинете.','catalog'],
 ['templates/faza/index.html','/templates/faza/','Фаза — шаблон сайта электрика с калькулятором работ | BELIN','Готовый сайт электрика за 7 000 ₽. Клиент рассчитывает стоимость монтажа по комнатам и скачивает смету. Цены и минимальный заказ меняются в кабинете.','catalog'],
 ['templates/luch/index.html','/templates/luch/','Луч — шаблон сайта фотостудии с расчётом аренды | BELIN','Готовый сайт фотостудии за 7 000 ₽. Расчёт аренды по часам, размеру группы и комплекту света. Настройте цены и фотографии в кабинете.','catalog'],
 ['templates/takt/index.html','/templates/takt/','Такт — шаблон сайта оконной компании с расчётом сметы | BELIN','Готовый сайт для установки пластиковых окон за 7 000 ₽. Чертёж по размерам, выбор створок и скачивание сметы с монтажом. Измените ставки в редакторе.','catalog'],
 ['templates/bort/index.html','/templates/bort/','Борт — шаблон сайта грузоперевозок с калькулятором | BELIN','Готовый сайт грузоперевозок за 7 000 ₽. Подбор машины по габаритам и весу, схема загрузки кузова и расчёт цены поездки с грузчиками. Откройте демо.','catalog'],
 ['templates/dubl/index.html','/templates/dubl/','Дубль — шаблон сайта барбершопа с подбором времени на двоих | BELIN','Готовый сайт барбершопа за 7 000 ₽. Выбор услуг, подбор двух барберов на одно время, расчёт стоимости, редактор цен и смен. Попробуйте демо.','catalog'],
 ['templates/mimoza/index.html','/templates/mimoza/','Мимоза — шаблон сайта салона красоты с планированием визита | BELIN','Готовый сайт салона красоты за 7 000 ₽. Выбор мастеров и процедур, подбор времени по графику, расчёт стоимости и длительности визита. Попробуйте демо.','catalog'],
 ['templates/krug/index.html','/templates/krug/','Круг — шаблон сайта шиномонтажа с калькулятором | BELIN','Готовый сайт шиномонтажа за 7 000 ₽. Определение диаметра по маркировке, расчёт замены шин, балансировки и хранения, редактор цен. Откройте демо.','catalog'],
 ['templates/hod/index.html','/templates/hod/','Ход — шаблон сайта автосервиса с калькулятором | BELIN','Готовый сайт автосервиса за 7 000 ₽. Три класса машин, расчёт стоимости работ и запчастей, выбор времени визита и редактор тарифов. Откройте демо.','catalog'],
 ['templates/proem/index.html','/templates/proem/','Проём — шаблон сайта ремонта квартир с калькулятором','Одностраничный сайт для студии ремонта за 7 000 ₽. Сравнение интерьера до и после, расчёт стоимости работ и материалов, редактор и демоверсия.','catalog'],
 ['services/ecommerce.html',...ecommerceMeta,'ecommerce'],
 ['studio.html','/studio','Команда BELIN — дизайн, разработка и маркетинг','Кто работает над сайтами, магазинами и приложениями BELIN. Роли в студии и этапы работы на примерах Пипл, Инжекса и MindShift.','studio'],
 ['index.html','/','BELIN — студия дизайна и разработки сайтов','Студия дизайна и разработки BELIN. Создаём сайты, фирменный стиль, веб-приложения и сервисы автоматизации. Портфолио, услуги и цены.','home'],
 ['services.html','/services','Разработка сайтов, дизайн и digital-услуги — BELIN','Услуги BELIN для бизнеса: сайты, брендинг, дизайн, SEO, реклама, боты и автоматизация. Описания, цены и обсуждение задачи со студией.','services'],
 ['templates.html','/templates','Шаблоны сайтов для бизнеса — BELIN template','Выберите шаблон сайта по задаче, сравните примеры для разных отраслей, посмотрите демоверсии на телефоне и компьютере и уточните стоимость запуска.','catalog'],
 ['templates/clean/index.html','/templates/clean/','Clean — шаблон сайта клининга с редактором','Шаблон сайта клининга Clean: услуги, калькулятор, заявки и редактор. 7 000 ₽, домен и хостинг на первый год; адаптация и настройка +5 000 ₽.','catalog']
];
for(const [path,url,title,description,style] of pages){
 const {document}=parseHTML(url===shopPath?shop:url==='/studio'?studio:await readFile(file('public/'+path),'utf8'));
 function meta(name,content,property=false){let q=property?'property':'name',e=document.head.querySelector(`meta[${q}="${name}"]`);if(!e){e=document.createElement('meta');e.setAttribute(q,name);document.head.append(e)}e.setAttribute('content',content)}
 document.title=title;meta('description',description);meta('theme-color','#ffffff');meta('robots','index, follow, max-image-preview:large');
 let canonical=document.head.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}canonical.href=origin+url;
 for(const [k,v] of Object.entries({'og:title':title,'og:description':description,'og:url':origin+url,'og:type':'website','og:locale':'ru_RU','og:site_name':'BELIN','twitter:title':title,'twitter:description':description}))meta(k,v,k.startsWith('og:'));
 for(const e of [...document.head.querySelectorAll('link[rel="stylesheet"]')])e.remove();let link=document.createElement('link');link.rel='stylesheet';link.href=css[style];document.head.append(link);


 for(const a of document.querySelectorAll('a[href="/#approach"]'))a.setAttribute('href','/studio');
 const byTitle=new Map(services.map(s=>[s.title,s.price]));
 for(const el of document.querySelectorAll('[data-price]'))el.textContent=byTitle.get(el.previousElementSibling.textContent)||'По запросу';
 if(url==='/services'){
   const section=document.querySelector('#solutions');
   section.className='plans';
   section.innerHTML=comparisonHTML(offers);
   section.hidden=!section.innerHTML;
   const gain=document.querySelector('[data-brand-saving]');
   gain.textContent=offers.notes.get(44)?.value||'';
   gain.hidden=!gain.textContent;
 }
 const total=document.querySelector('#direction-count');if(total)total.textContent=services.length;
 const list=document.querySelector('#catalog-grid');if(list){list.innerHTML=services.map(x=>`<article class="catalog-card" data-service-id="${esc(x.id)}" data-note="${esc(x.price_note)}"><div class="catalog-card-top"><span>${esc(x.category)}</span><span>#${esc(x.id)}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.description||'Обсудим состав работ.')}</p><div class="catalog-card-bottom"><strong>${esc(x.price||'По запросу')}</strong><a href="${isShop(x)?shopPath:esc(enquiryURL('service',x.title))}">${isShop(x)?'Состав и расчёт':'Обсудить'} ↗</a></div></article>`).join('');const count=document.querySelector('#catalog-count');if(count)count.textContent='Найдено услуг: '+services.length;}
 const tg=document.querySelector('#template-grid');if(tg)tg.innerHTML=templates.map(templateCard).join('');
 const graph=[organization,{'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'BELIN',inLanguage:'ru-RU',publisher:{'@id':organization['@id']}},{'@type':['/services','/templates'].includes(url)?'CollectionPage':'WebPage','@id':origin+url+'#webpage',url:origin+url,name:title,description,inLanguage:'ru-RU',isPartOf:{'@id':origin+'/#website'}}];
 if(url===shopPath){
   const id=origin+url+'#service';
   graph[2].mainEntity={'@id':id};
   graph.push({'@type':'Service','@id':id,name:shopName,serviceType:'Разработка интернет-магазинов',url:origin+url,description,provider:{'@id':organization['@id']}});
   graph.push({'@type':'BreadcrumbList',itemListElement:[['BELIN','/'],['Услуги','/services'],['Интернет-магазины',url]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:origin+path}))});
 }else if(url!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'BELIN',item:origin+'/'},{'@type':'ListItem',position:2,name:url==='/studio'?'Студия':url.startsWith('/templates/')?'Шаблоны':url==='/services'?'Услуги':'Шаблоны',item:origin+(url.startsWith('/templates/')?'/templates':url)},...(url.startsWith('/templates/')?[{'@type':'ListItem',position:3,name:templates.find(t=>t.details_url===url)?.title||title,item:origin+url}]:[])]});
 if(url==='/studio'){graph[2]['@type']='AboutPage';graph[2].about={'@id':organization['@id']};organization.founder={'@type':'Person',name:'Тимофей Белин'};}
 if(url==='/services')graph.push({'@type':'ItemList',name:'Услуги BELIN',numberOfItems:services.length,itemListElement:services.map((x,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'Service',name:x.title,description:x.description,...(isShop(x)?{url:origin+shopPath}:{}),provider:{'@id':organization['@id']}}}))});
 if(url==='/templates')graph.push({'@type':'ItemList',name:'Шаблоны',numberOfItems:templates.length,itemListElement:templates.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.title,url:new URL(safeURL(x.details_url)||safeURL(x.demo_url)||'/templates',origin).href}))});
 for(const old of document.head.querySelectorAll('script[type="application/ld+json"]'))old.remove();const ld=document.createElement('script');ld.type='application/ld+json';ld.setAttribute('data-belin-seo','');ld.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');document.head.append(ld);
 // Public navigation works for crawlers and clients without JavaScript, too.
 const header=document.querySelector('[data-site-header]');if(header&&!header.querySelector('a'))header.innerHTML='<div class="shell-bar"><a class="belin-brand shell-logo" href="/" aria-label="BELIN — главная"><img class="belin-brand-full" src="/assets/belin-logo-dark.svg" width="132" height="47" alt="BELIN"></a><nav class="seo-navigation" aria-label="Навигация"><a href="/services">Услуги</a><a href="/templates">Шаблоны</a><a href="/#contacts">Контакты</a><a href="/dashboard/">Кабинет</a></nav></div>';
 if(url==='/templates'||url.startsWith('/templates/')){
   const mark=header.querySelector('.wordmark');
   mark.classList.add('template-mark');
   mark.innerHTML='<img src="/assets/template-wordmark.svg" width="4670" height="760" alt="BELIN template">';
 }
 const samples=document.querySelector('#template .template-samples');
 if(samples)samples.innerHTML=templates.filter(x=>safeURL(x.image)).slice(0,3).map(t=>`<img loading="lazy" src="${esc(safeURL(t.image))}" width="1280" height="790" alt="">`).join('');
 for(const nav of document.querySelectorAll('header nav, footer nav')){
   const after=nav.querySelector('a[href="/studio"]');
   if(after&&!nav.querySelector('a[href="/blog"]')){
     const link=document.createElement('a'); link.href='/blog'; link.textContent='Журнал'; after.after(link);
   }
 }
 for(const img of document.querySelectorAll('img[src]')){
   const pair=measured[img.getAttribute('src')];
   if(!Array.isArray(pair)||img.hasAttribute('width')&&img.hasAttribute('height'))continue;
   img.setAttribute('width',String(pair[0]));
   img.setAttribute('height',String(pair[1]));
   if(img.closest('.studio-sign, .product-pair, .template-screen'))img.style.height='auto';
 }
 await writeFile(file('public/'+path),'<!doctype html>'+document.documentElement.outerHTML.replace(/^<!doctype html>/i,''));
}
console.log(`SEO HTML ready: ${services.length} services, ${templates.length} templates, ${pages.length} pages`);
