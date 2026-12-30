import {pathFor,picture,topics} from './journal.mjs';
import {widgets,budgetWidget} from './journal-tools.mjs';
import {sizes} from '../public/assets/image-sizes.mjs';
import {safeURL,escapeHTML as esc} from '../public/assets/storefront.mjs';

const origin='https://belin.su',root='/blog',assets='/assets/journal/';
const glyphs={
  right:'M3 12h17M13 5l7 7-7 7',up:'M5 19 19 5M5 5h14v14',down:'M12 3v17M5 13l7 7 7-7',back:'M21 12H4M11 5l-7 7 7 7',
  save:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
  close:'M5 5l14 14m0-14L5 19',copy:'M9 8h11v13H9zM5 16H3V3h11v2',
  rss:'M4 5a15 15 0 0 1 15 15M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
};
const icon=(name)=>`<svg class="ic ic-${name}" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`;
const num=i=>String(i).padStart(2,'0');
const date=v=>new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(v)).replace(/\sг\.$/,'');
const time=a=>Math.max(1,Math.ceil(a.body.replace(/\]\([^)]*\)/g,']').split(/\s+/).length/175));
const toolNames={delivery:'Проверка корзины',window:'Проверка сметы',budget:'Калькулятор',platform:'Практикум',leads:'Диагностика',cities:'Два города'};
const useTool={delivery:'Решить задачу',window:'Проверить себя',budget:'Рассчитать бюджет',platform:'Подобрать платформу',leads:'Проверить заявку',cities:'Сравнить тексты'};
const word=`<a class="brand" href="/blog" aria-label="BELIN Journal — главная"><img src="${assets}wordmark.svg" height="760" width="3962" alt="belin. journal"></a>`;
const header=article=>`<header class="mast" id="top"><div class="wrap mast-in">${word}
  <nav aria-label="Меню журнала"><a class="about-link" href="#about">О журнале</a>
    <a class="tool search-link" aria-label="Поиск по журналу" href="/blog?search=1#find">${icon('search')}</a>
    <a class="tool library" href="/blog?saved=1" aria-label="Сохранённые статьи">${icon('save')}<span hidden data-count></span></a>
    <a class="studio" href="/"><span>Студия<span> BELIN</span></span> ${icon('up')}</a>
  </nav></div>${article?'<div class="progress" aria-hidden="true"></div>':''}</header>`;
const footer=`<footer id="about"><div class="wrap"><div class="foot-top"><div>${word}<p>Журнал студии BELIN о дизайне, разработке и маркетинге. Разбираем задачи бизнеса на примерах из нашей практики.</p></div><nav aria-label="Студия"><a href="/">Студия BELIN ${icon('up')}</a><a href="/cases">Кейсы</a><a href="/services">Услуги</a><a href="/studio">Команда</a></nav><nav aria-label="О журнале"><a href="/blog">Все материалы</a><a href="/blog?saved=1">Сохранённое</a><a href="/blog/feed.xml">${icon('rss')} RSS</a><a href="/#contacts">Связаться со студией ${icon('up')}</a></nav></div>
  <div class="fine"><span>© BELIN ${new Date().getUTCFullYear()}</span><a href="/privacy">Политика обработки данных</a><a href="#top">Наверх ↑</a></div></div></footer>
  <div hidden class="notify" role="status" aria-live="polite"></div>`;
const cover=(a,first=false)=>{
  const src=picture(a.cover)||assets+'platform.webp',responsive=/^\/assets\/journal\/(budget|leads|platform|ural)\.webp$/.test(src);
  return `<img src="${esc(src)}" alt="${esc(a.alt)}" width="1536" height="1024" ${responsive?'srcset="'+src.replace('.webp','-720.webp')+' 720w, '+src+' 1536w" sizes="(max-width:760px) 94vw, (max-width:1500px) 51vw, 810px"':''} decoding="async" ${first?'fetchpriority="high"':'loading="lazy"'}>`;
};
const bookmark=(a)=>`<button type="button" class="bookmark tool" data-save="${esc(a.slug)}" aria-label="Сохранить статью" aria-pressed="false" title="Сохранить статью">${icon('save')}</button>`;
const meta=a=>`<div class="meta"><time datetime="${esc(a.publishedAt)}">${date(a.publishedAt)}</time><span>${icon('clock')} ${time(a)} мин</span></div>`;
const kicker=a=>`<div class="kicker"><span>${esc(a.category)}</span>${toolNames[a.widget]?'<span>'+toolNames[a.widget]+'</span>':''}</div>`;
// Index the vocabulary of live pages only, without URLs, markup or a duplicate body.
const vocabulary=a=>[...new Set((a.description+' '+a.body).replace(/\]\([^)]*\)/g,' ').toLowerCase().match(/[\p{L}\d]{2,}/gu))].join(' ');
const card=(a,hero=false,search=false)=>`<article class="story${hero?' feature':''}" data-story="${esc(a.slug)}" ${search?'data-search="'+esc(vocabulary(a))+'"':''} data-topic="${esc(a.category)}">
  <div class="artwork">${cover(a,hero)}</div>
  <div class="summary">${kicker(a)}<h2><a href="${pathFor(a)}">${esc(a.title)}</a></h2>
  <p>${esc(a.intro)}</p><div class="under">${meta(a)}<span class="go">${icon('up')}</span></div></div>
  ${bookmark(a)}</article>`;

function front(items){
 const categories=topics.filter(t=>items.some(a=>a.category===t));
 return `<main class="wrap front"><h1 class="visually-hidden">BELIN Journal — о дизайне, разработке и маркетинге</h1>
   <div class="filters"><nav class="tabs-list" aria-label="Рубрики"><a data-topic="" aria-current="true" href="/blog">Все материалы</a>${categories.map(t=>`<a href="/blog?topic=${encodeURIComponent(t)}" data-topic="${esc(t)}">${esc(t)}</a>`).join('')}</nav>
   <button type="button" class="topics-arrow" hidden aria-label="Ещё рубрики">${icon('right')}</button>
   <a class="rss" href="/blog/feed.xml">${icon('rss')} RSS</a></div>
   <form action="/blog" id="find" role="search" hidden><label class="visually-hidden" for="phrase">Найти статью</label>${icon('search')}<input type="search" name="q" id="phrase" placeholder="Поиск по журналу" maxlength="120" autocomplete="off"><button type="button" class="tool" aria-label="Закрыть поиск" data-close>${icon('close')}</button></form>
   <div class="results" hidden><h2 aria-live="polite"></h2><a href="/blog" data-all>Все материалы ${icon('right')}</a></div>
   <div class="listing">${items.map((a,i)=>(i===1?`<div class="break"><h2>Ещё в журнале</h2><span>${num(items.length-1)}</span></div>`:'')+card(a,i===0,true)).join('')}</div>
   <div class="blank" ${items.length?'hidden':''}><p>${items.length?'Попробуйте другую формулировку или выберите все рубрики.':'Готовим новые публикации.'}</p><a href="/blog" data-all>Ко всем статьям ${icon('right')}</a></div>
 </main>`;
}

// This is a deliberately small authoring format. User HTML is never interpreted.
function inline(value,articles){
 const re=/\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\n]+)\)/g;
 let html='',pos=0;
 for(const m of value.matchAll(re)){
   html+=esc(value.slice(pos,m.index));
   if(m[1])html+='<strong>'+esc(m[1])+'</strong>';
   else{
     const url=safeURL(m[3]);
     const present=!url.startsWith('/blog/')||articles.some(a=>pathFor(a)===url);
     html+=url&&present?`<a href="${esc(url)}">${esc(m[2])}</a>`:esc(m[2]);
   }
   pos=m.index+m[0].length;
 }
 return html+esc(value.slice(pos));
}
const cells=line=>line.replace(/^\|\s*|\s*\|$/g,'').split(/\s*\|\s*/);
export function formatBody(body,articles,toolHTML=''){
 let toolAt=0;
 const toc=[],parts=[],lines=body.split('\n').map(l=>l.trim()).filter(Boolean),format=t=>inline(t,articles);
 for(let i=0;i<lines.length;i++){
   const line=lines[i],rows=[line];
   function more(re){while(i+1<lines.length&&re.test(lines[i+1]))rows.push(lines[++i])}
   if(line==='[[практикум]]'){
     if(toolHTML){
       toolAt=toc.length;
       parts.push(toolHTML);
       toolHTML='';
     }
   }else if(/^## /.test(line)){
     const title=line.slice(3);
     toc.push(title);
     parts.push(`<h2 id="part-${toc.length}">${esc(title)}</h2>`);
   }else if(/^### /.test(line))parts.push('<h3>'+esc(line.slice(4))+'</h3>');
   else if(line.startsWith('> '))parts.push('<aside class="note">'+format(line.slice(2))+'</aside>');
   else if(line.startsWith('~ '))parts.push('<p class="caption">'+format(line.slice(2))+'</p>');
   else if(line.startsWith('| ')){
     more(/^\| /);
     const head=cells(rows.shift());
     parts.push(`<div class="sheet"><table><thead><tr>${head.map(h=>'<th scope="col">'+format(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+cells(r).map((cell,j)=>'<td data-heading="'+esc(head[j]||'')+'">'+format(cell)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`);
   }else if(line.startsWith('+ ')){
     more(/^\+ /);
     parts.push(`<div class="stats">${rows.map(r=>'<div>'+cells(r.slice(2)).map((c,k,arr)=>k===(arr.length===3?1:0)?'<strong>'+format(c)+'</strong>':'<span>'+format(c)+'</span>').join('')+'</div>').join('')}</div>`);
   }else if(/^\d+\. |^- /.test(line)){
     const ol=line[0]!=='-',el=ol?'ol':'ul';
     more(ol?/^\d+\. /:/^- /);
     parts.push('<'+el+'>'+rows.map(r=>'<li>'+format(r.replace(/^(?:\d+\.|-)\s+/,''))+'</li>').join('')+'</'+el+'>');
   }else{
     const match=line.match(/^!\[([^\]]+)\]\(([^)]+)\)$/),src=match&&picture(match[2]);
     if(src){
       const [w,h]=sizes[src]||[1200,800];
       const caption=lines[i+1]?.startsWith('~ ')?'<figcaption>'+format(lines[++i].slice(2))+'</figcaption>':'';
       parts.push(`<figure><div><img src="${esc(src)}" alt="${esc(match[1])}" width="${w}" height="${h}" loading="lazy" decoding="async"></div>${caption}</figure>`);
     }else parts.push('<p>'+format(line)+'</p>');
   }
 }
 return {toc,toolAt,bodyHTML:toolHTML+parts.join('\n')};
}

function article(a,items,templates){
 const tool=a.widget?'<div id="interactive">'+(a.widget==='budget'?budgetWidget(templates):widgets[a.widget])+'</div>':'';
 const {toc,toolAt,bodyHTML}=formatBody(a.body,items,tool);
 // Keep recommendations for editorial features within the same section.
 const next=items.filter(x=>x.slug!==a.slug && (a.ctaURL||x.category===a.category)).sort((x,y)=>Number(y.category===a.category)-Number(x.category===a.category)).slice(0,2);
 const links=toc.map((t,i)=>`<a href="#part-${i+1}">${esc(t)}</a>`);
 if(tool)links.splice(toolAt,0,'<a href="#interactive">'+toolNames[a.widget]+'</a>');
 const chapter='<nav class="chapters" aria-label="Разделы статьи">'+links.join('')+'</nav>';
 return `<main class="wrap"><article class="reader">
  <nav class="crumbs" aria-label="Хлебные крошки"><a href="/blog">${icon('back')} Все материалы</a><a href="/blog?topic=${encodeURIComponent(a.category)}">${esc(a.category)}</a></nav>
  <div class="opening"><div class="opening-copy">${kicker(a)}
   <h1>${esc(a.title)}</h1><p class="intro">${esc(a.intro)}</p>
   <div class="by"><b>${esc(a.author)}</b>${meta(a)}</div>
   <div class="acts"><a class="cut" href="${a.widget?'#interactive':'#reading'}">${useTool[a.widget]||'Читать статью'} ${icon('down')}</a>
    ${bookmark(a)}<button type="button" class="tool copy" data-copy aria-label="Скопировать ссылку" title="Скопировать ссылку">${icon('copy')}</button></div>
  </div><div class="artwork">${cover(a,true)}</div></div>
  <div class="reading" id="reading"><aside class="side"><div><h2>Содержание</h2>${chapter}<a class="upward" href="#top">Наверх ↑</a></div></aside>
    <div class="prose"><details class="contents"><summary>Содержание</summary>${chapter}</details>
    ${bodyHTML||'<p>Здесь появится текст статьи.</p>'}
    ${a.updatedAt!==a.publishedAt?'<p class="caption">Обновлено '+date(a.updatedAt)+'</p>':''}
    <div class="end"><a href="/blog">${icon('back')} Все материалы</a><button type="button" data-copy>${icon('copy')} Скопировать ссылку</button></div>
    ${a.ctaTitle&&a.ctaAction&&safeURL(a.ctaURL)?`<aside class="cta"><h2>${esc(a.ctaTitle)}</h2><p>${esc(a.ctaText)}</p><a class="cut" href="${esc(a.ctaURL)}">${esc(a.ctaAction)} ${icon('up')}</a></aside>`:''}
    </div>
  </div></article>
 ${next.length?`<section class="next"><div class="break"><h2>Читайте также</h2></div><div class="listing">${next.map(c=>card(c)).join('')}</div></section>`:''}</main>`;
}

export function journalHTML(items,slug='',preview=null,templates=[]){
 const a=preview||items.find(item=>item.slug===slug),missing=!!slug&&!a;
 const url=origin+(a?pathFor(a):root);
 const title=missing?'Материал не найден':a?a.title+' — BELIN Journal':'BELIN Journal — журнал о дизайне, разработке и маркетинге';
 const desc=a?.description||a?.intro||'Калькуляторы, практические руководства и разборы проектов BELIN. Как спланировать бюджет, выбрать платформу и найти потерянные заявки.';
 const image=new URL(a?.cover||items[0]?.cover||'/assets/belin-social.png',origin).href;
 const publisher={'@type':'Organization',name:'BELIN',url:origin+'/',logo:origin+'/assets/belin-logo-dark.svg'};
 const ld={'@context':'https://schema.org','@graph':[
   {'@type':'BreadcrumbList',itemListElement:[['BELIN',origin+'/'],['Журнал',origin+root],...(a?[[a.title,url]]:[])].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))},
   a?{'@type':'BlogPosting',headline:a.title,description:desc,inLanguage:'ru',mainEntityOfPage:url,url,image,datePublished:a.publishedAt,dateModified:a.updatedAt,author:{'@type':a.author==='Редакция BELIN'?'Organization':'Person',name:a.author},publisher,articleSection:a.category,isPartOf:{'@type':'Blog',name:'BELIN Journal',url:origin+root}}
    :{'@type':'Blog',url,name:'BELIN Journal',inLanguage:'ru',description:desc,publisher,blogPost:items.map(x=>({'@type':'BlogPosting',headline:x.title,url:origin+pathFor(x),datePublished:x.publishedAt}))}
 ]};
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
 ${preview||missing?'<meta name="robots" content="noindex,nofollow">':'<link rel="canonical" href="'+esc(url)+'"><script type="application/ld+json">'+JSON.stringify(ld).replaceAll('<','\\u003c')+'</script>'}
 <meta property="og:title" content="${esc(title)}"><meta property="og:type" content="${a?'article':'website'}"><meta property="og:url" content="${esc(url)}">
 <meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="BELIN Journal"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(image)}">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:image" content="${esc(image)}">
 <link rel="icon" href="/favicon.svg"><link rel="alternate" type="application/rss+xml" href="/blog/feed.xml" title="BELIN Journal">
 <link rel="preload" href="/assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/fonts/onest.css">
 <link rel="stylesheet" href="${assets}journal.css">${a?.widget==='cities'?'<link rel="stylesheet" href="'+assets+'cities.css">':a?.widget?'<link rel="stylesheet" href="'+assets+'tools.css"><script defer src="'+assets+'tools.js"></script>':''}
 <script defer src="${assets}journal.js"></script></head><body${preview?' data-preview':''}>
 ${header(!!a)}${missing?'<main class="wrap blank"><h1>Материал не найден</h1><a href="/blog">К журналу ↗</a></main>':a?article(a,items,templates):front(items)}${footer}</body></html>`;
}
export function rss(items){
 return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>BELIN Journal</title><link>${origin}/blog</link><description>Практика студии BELIN. Дизайн, разработка и маркетинг.</description><language>ru</language>
 ${items.map(a=>`<item><title>${esc(a.title)}</title><link>${origin+pathFor(a)}</link><guid>${origin+pathFor(a)}</guid><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate><description>${esc(a.intro)}</description></item>`).join('\n')}
 </channel></rss>`;
}
