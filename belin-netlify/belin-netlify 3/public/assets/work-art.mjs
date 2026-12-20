// The same art direction for editorial cards and server-rendered case pages.
import {sizes} from './image-sizes.mjs';
export function dimensions(src){
 const pair=Object.hasOwn(sizes,src)?sizes[src]:null;
 return pair?' width="'+pair[0]+'" height="'+pair[1]+'"':'';
}
const escape=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
export function workArt(c,first=false){
 const key=escape(c.slug);
 const img=(src,cls,alt='')=>`<img class="${cls}" alt="${escape(alt)}" src="${escape(src)}"${dimensions(src)} loading="${first?'eager':'lazy'}" decoding="async">`;
 const main=img(c.cover||c.image,'work-main',c.alt);
 const phone=c.mobile?img(c.mobile,'work-mob'):'';
 const extra=(asset,cls='work-inset')=>img('/assets/cases/'+asset,cls);
 const device=(model,screen,cls='')=>`<span class="mock-${model} ${cls}">${img(screen,'mock-screen')}${extra(model+'-frame.webp','mock-frame')}</span>`;
 let body=main+phone;
 switch(c.slug){
 case 'inzheks':body=extra('inzheks-scene.webp','work-main')+'<span class="mock-set">'+device('imac',c.cover||c.image)+device('iphone',c.mobile)+'</span>';break;
 case 'warehouse-saas':body=main+'<strong>MindShift</strong>'+device('iphone','/assets/cases/mindshift-worker.webp','mock-staff')+device('iphone','/assets/cases/mindshift-lead.webp','mock-lead');break;
 case 'kris-clean':body=main+'<strong>KRIS<span>CLEAN</span></strong><i>До / После</i>';break;
 case 'chvch':body=main+extra('chvch-8.jpg');break;
 case 'scanplan':body=main+'<strong>СКАН<br>ПЛАН</strong><i>3D / Лазерное сканирование</i>';break;
 case 'people':body=extra('people-team.webp','work-main')+extra('people-offer.webp');break;
 case 'belin-display':body=main;break;
 case 'belin-platform':body=main+extra('platform-phone.webp');break;
 case 'tehsnabstroy':body=extra('tss-original.jpg','work-main')+phone;break;
 case 'rosa':case 'sloy':body=main;break;
 }
 return `<div class="work-art art-${key}" role="img" aria-label="${escape(c.client||c.title)} — ${escape(c.headline||c.title)}"><div aria-hidden="true">${body}</div></div>`;
}
