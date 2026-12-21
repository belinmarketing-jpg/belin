import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import catalog from '../data/public-catalog.json' with {type:'json'};
import {shopName,shopPath,shopRates,estimate,rub} from '../public/assets/shop-estimate.mjs';
import {ecommerce} from '../lib/ecommerce.mjs';
import {edition} from '../lib/journal.mjs';
import {renderJournal} from '../netlify/functions/journal.mjs';
import {sitemap} from '../lib/portfolio-html.mjs';
const read=file=>readFile(new URL('../public/'+file,import.meta.url),'utf8');
const doc=html=>parseHTML(html).document;
const home=await read('index.html');
const page=doc(await read('services/ecommerce.html'));
const rates=shopRates(catalog.services);

test('Store estimate separates development, additional manual work, self-entry and import',()=>{
 assert.deepEqual(rates,{shop:{value:93500,from:true},fees:{basic:315,extended:385,complex:455}});
 for(const [mode,count,value] of [['basic',100,125000],['extended',20,101200],['complex',20,102600],['basic',0,93500],['self',100,93500]]){
   const q=estimate(rates,mode,count);
   assert.equal(q.total,'от '+rub(value));
   assert.ok(q.summary.includes(q.total));
 }
 assert.equal(estimate(rates,'import',100).total,'По запросу');
 assert.equal(estimate(rates,'import',NaN).invalid,undefined);
 assert.ok(!estimate(rates,'self',100).summary.includes('100'));
 for(const units of [NaN,Infinity,-10,0.5,10001,'500'])assert.ok(estimate(rates,'basic',units).invalid);
 assert.equal(estimate(rates,'basic',10000).total,'от '+rub(3243500));
 assert.ok(estimate(rates,'missing',0).invalid);
});

test('Quote follows the public catalog, dropping unavailable or ambiguous units',()=>{
 const change=(id,entry)=>shopRates(catalog.services.map(r=>r.id===id?{...r,...entry}:r));
 assert.equal(estimate(change(24,{price:'375 ₽'}),'basic',2).total,'от '+rub(94250));
 assert.equal(estimate(change(95,{price:'98 500 ₽'}),'basic',2).total,rub(99130));
 for(const entry of [{published:false},{title:'Другая услуга'},{price:'от 950 ₽'},{price:'13 ₽ / мес'},{price_note:'В час'},{price:'100 — 400 ₽'}]){
    assert.equal(estimate(change(24,entry),'basic',1).total,'По запросу');
    assert.equal(estimate(change(24,entry),'self',1).total,'от '+rub(93500));
 }
 assert.equal(estimate(change(95,{published:false}),'basic',1).total,'По запросу');
 const offline=doc(ecommerce([],home));
 assert.equal(offline.querySelector('[data-base]').textContent,'По запросу');
 assert.equal(offline.querySelector('#shop-total').textContent,'По запросу');
});

test('Shop lead form reuses the registered fields and unmodified consent without duplicate Netlify definitions',()=>{
 const original=doc(home).querySelector('#lead-form'),form=page.querySelector('#lead-form');
 const names=f=>[...f.querySelectorAll('[name]')].map(e=>e.getAttribute('name')).sort();
 assert.deepEqual(names(form),names(original));
 assert.equal(form.getAttribute('action'),original.getAttribute('action'));
 assert.equal(form.hasAttribute('data-netlify'),false);
 for(const key of ['form-name','policy-version','consent','website'])assert.equal(form.querySelector('[name="'+key+'"]').outerHTML,original.querySelector('[name="'+key+'"]').outerHTML);
 assert.equal(form.querySelector('.consent').textContent,original.querySelector('.consent').textContent);
 assert.equal(form.querySelector('[name=service]').getAttribute('value'),shopName);
 assert.equal(form.querySelectorAll('[required]').length,3);
 assert.equal(form.querySelectorAll('[checked]').length,0);
 assert.equal(form.querySelector('#attach-estimate').hasAttribute('name'),false);
});

test('Search, sharing, calculator, service, case and both editorial links remain accessible',async()=>{
 const schema=JSON.parse(page.querySelector('[type="application/ld+json"]').textContent)['@graph'];
 const service=schema.find(x=>x['@type']==='Service');
 assert.equal(service.url,'https://belin.su'+shopPath);
 assert.equal(schema.find(x=>x['@type']==='WebPage').mainEntity['@id'],service['@id']);
 assert.deepEqual(schema.find(x=>x['@type']==='BreadcrumbList').itemListElement.map(x=>x.item),['https://belin.su/','https://belin.su/services',service.url]);
 assert.ok(sitemap([]).includes('<loc>'+service.url+'</loc>'));
 assert.equal(page.querySelector('h1').textContent,shopName);
 assert.equal(page.querySelector('#shop-total').textContent,estimate(rates,'basic',100).total);
 assert.deepEqual(JSON.parse(page.querySelector('[data-rates]').getAttribute('data-rates')),rates);
 assert.equal(page.querySelectorAll('.shop-shots img').length,3);
 const ids=[...page.querySelectorAll('[id]')].map(node=>node.id);
 assert.equal(ids.length,new Set(ids).size);
 for(const link of page.querySelectorAll('a[href^="#"]'))assert.ok(ids.includes(link.getAttribute('href').slice(1)));
 for(const b of page.querySelectorAll('[aria-controls]'))assert.ok(ids.includes(b.getAttribute('aria-controls')));
 const all=doc(await read('services.html'));
 assert.ok(all.querySelector('#direction-grid a[href="'+shopPath+'"]'));
 assert.ok(all.querySelector('[data-service-id="95"] a[href="'+shopPath+'"]'));
 assert.ok(page.querySelector('a[href="/cases/inzheks"]'));
 const {articles}=edition();
 for(const slug of ['stoimost-saita','vybor-platformy']){
   const {body}=renderJournal({path:'/blog/'+slug,httpMethod:'GET'},articles);
   assert.ok(doc(body).querySelector('.prose a[href="'+shopPath+'"]'));
   assert.ok(page.querySelector('a[href^="/blog/'+slug+'"]'));
 }
});
