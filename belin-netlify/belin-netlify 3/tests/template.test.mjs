import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateCard,templatePreview,templateKey} from '../public/assets/storefront.mjs';
import {budgetWidget} from '../lib/journal-tools.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';

const doc=html=>parseHTML(html).document;
const live={id:100,title:'Кафе & кофейня',category:'Еда',published:true,price:'18 000 ₽',description:'Бронирование'};
const source=name=>readFile(new URL('../public/'+name,import.meta.url),'utf8');

test('collection, filters and empty dialog have no product data outside catalog cards',async()=>{
 const catalog=doc(await source('templates.html'));
 const grid=catalog.querySelector('#template-grid');
 assert.equal(grid.querySelectorAll('[data-template]').length,mergeTemplates().length);
 for(const t of mergeTemplates()){
   const c=grid.querySelector('[data-template="'+templateKey(t)+'"]');
   assert.equal(c.querySelector('h2').textContent,t.title);
   assert.equal(c.querySelector('[data-template-demo]').getAttribute('href'),t.demo_url);
   assert.equal(new URL(c.querySelector('.buy').getAttribute('href'),'https://belin.su').searchParams.get('template'),t.title);
 }
 grid.remove();
 assert.ok(catalog.querySelector('#template-dialog'));
 assert.doesNotMatch(catalog.querySelector('main').outerHTML,/clean|329 ₽|7 000|клининг/i);
 const main=doc(await source('index.html'));
 assert.equal(main.querySelector('#template a').getAttribute('href'),'/templates');
 assert.equal(new Set([...main.querySelectorAll('#template img')].map(img=>img.getAttribute('src'))).size,3);
});

test('future public template can be quoted independently with or without a demo and without a ready renderer',()=>{
 const rows=mergeTemplates([{...live,published:false,title:'Черновик'},live]);
 assert.equal(rows.length,4);
 const item=rows.at(-1),d=doc(templateCard(item));
 assert.equal(item.title,live.title);
 assert.equal(d.querySelector('h2').textContent,live.title);
 assert.equal(d.querySelector('[data-template-demo]'),null);
 assert.equal(d.querySelector('img'),null);
 assert.equal(d.querySelector('.template-price').textContent,live.price);
 assert.doesNotMatch(templateCard(item),/clean|329|7 000/i);
 assert.ok(d.querySelector('[data-template-details]'));
 assert.equal(new URL(d.querySelector('.buy').getAttribute('href'),'https://belin.su').searchParams.get('template'),live.title);
 const demo={...live,demo_url:'/templates/new/demo/',image:'/uploads/new.jpg'};
 assert.equal(templatePreview(demo),demo.image);
 assert.equal(doc(templateCard(demo)).querySelector('[data-template-demo]').getAttribute('href'),demo.demo_url);
 assert.equal(doc(templateCard({...live,demo_url:'javascript:alert(0)'})).querySelector('[data-template-demo]'),null);
});

test('template calculator starts without a product and uses only the chosen rates',()=>{
 const widget=doc(budgetWidget([live,{title:'Не опубликовано',published:false}]));
 assert.equal(widget.querySelector('[data-plan="0"]').textContent,'Шаблон');
 const list=[...widget.querySelectorAll('#template-model option')];
 assert.equal(list[0].getAttribute('value'),'');
 assert.deepEqual(list.slice(1).map(o=>o.textContent),['Clean','СЛОЙ','РОСА',live.title]);
 for(const el of list.slice(2)){
   assert.equal(el.hasAttribute('data-start'),false);
   assert.equal(el.hasAttribute('data-monthly'),false);
   assert.equal(new URL(el.dataset.url,'https://belin.su').searchParams.get('q'),el.textContent);
 }
 assert.equal(list.at(-1).dataset.cost,live.price);
 const {start,monthly,adaptation}=list[1].dataset;
 assert.equal(+start+12*monthly,10948);assert.equal(+start+12*monthly+Number(adaptation),15948);
 assert.equal(doc(budgetWidget([{title:'BELIN Clean',price:'По запросу'}])).querySelector('[data-monthly]'),null);
});

test('customer template routing is explicit and preserves existing hosted sites',async()=>{
 const old=siteTemplate('belin-clean'),id='11111111-1111-4111-8111-111111111111';
 assert.equal(templateForAddress('clean-'+id),old);
 assert.equal(typeof (await old.load()).render,'function');
 assert.equal(siteTemplate(),undefined);
 assert.equal(siteTemplate('belin-next'),undefined);
 assert.equal(templateForAddress('other-'+id),undefined);
 assert.equal(templateForAddress('clean-invalid'),undefined);
 assert.doesNotMatch(await source('dashboard/editor/index.html'),/belin-clean|renderClean/);
});
