import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {readFile} from 'node:fs/promises';
import {serviceDisplay} from '../public/assets/service-display.mjs';
import {renderReviews} from '../public/assets/reviews.mjs';
import {collection} from '../lib/portfolio.mjs';
import {html} from '../lib/portfolio-html.mjs';
import catalog from '../data/public-catalog.json' with {type:'json'};
const doc=async path=>parseHTML(await readFile(new URL('../public/'+path+'.html',import.meta.url),'utf8')).document;
test('Service copy keeps all price amounts and uses the same text in static HTML',async()=>{
 const rows=catalog.services.map(serviceDisplay),page=await doc('services');
 const numbers=s=>s.split('₽')[0].split(/\D\s+|\s+[—–/]\s+| или |, /).map(x=>x.replace(/\D/g,'')).filter(Boolean).map(Number).sort((a,b)=>a-b);
 assert.equal(rows.length,new Set(rows.map(s=>s.title)).size);
 for(const [i,s] of rows.entries()){
   assert.deepEqual(numbers(s.price),numbers(catalog.services[i].price),s.title);
   const item=page.querySelectorAll('#catalog-grid article')[i];
   assert.equal(item.querySelector('strong').textContent,s.price);
   assert.equal(item.querySelector('h3').textContent,s.title);
 }
 const logo=rows.find(x=>x.id===41);
 assert.equal(logo.price,'55 500 – 59 500 ₽');
 assert.equal(serviceDisplay({...logo,price:'от 1 ₽',description:'new'}).price,'от 1 ₽');
 assert.equal(serviceDisplay({...logo,price:'от 1 ₽',description:'new'}).description,'new');
 assert.ok(rows.every(x=>!x.price.includes('/')));
});
test('Studio, navigation and approvals remain usable when no review is published',async()=>{
 const d=await doc('studio'), section=d.querySelector('#reviews');
 assert.equal(d.querySelectorAll('.team-index details').length,8);
 assert.equal(d.querySelectorAll('.switch-examples article').length,3);
 assert.equal(d.querySelector('link[rel=canonical]').getAttribute('href'),'https://belin.su/studio');
 assert.ok((await doc('index')).querySelector('a[href="/studio"]'));
 const projects=[{url:'/cases/one',title:'One',published:true}];
 const sample={name:'N',role:'A · B | /cases/one',body:'<script>test</script>',published:false};
 renderReviews(section,{projects,testimonials:[sample]});assert.ok(section.hidden);
 renderReviews(section,{projects,testimonials:[{...sample,published:true}]});
 assert.equal(section.hidden,false);assert.equal(section.querySelector('figcaption').textContent,'N · A · B');
 assert.equal(section.querySelector('a').getAttribute('href'),'/cases/one');assert.ok(!section.querySelector('script'));
 renderReviews(section,{projects:[],testimonials:[{...sample,published:true}]});assert.ok(!section.querySelector('a'));
});
test('Portfolio includes grouped work, contextual enquiry and breadcrumbs',async()=>{
 const {visible}=collection([]), list=parseHTML(html(visible)).document;
 assert.equal(list.querySelectorAll('[data-group="Клиентские проекты"]').length,6);
 assert.equal(list.querySelectorAll('[data-group="Закрытые проекты"]').length,1);
 for(const c of visible){
   const d=parseHTML(html(visible,c.slug)).document;
   const crumb=JSON.parse(d.querySelectorAll('script[type="application/ld+json"]')[1].textContent);
   assert.equal(crumb.itemListElement[2].item,'https://belin.su/cases/'+c.slug);
   assert.equal(d.querySelector('.pf-action').getAttribute('href'),'/?reference='+c.slug+'#contacts');
 }
});
