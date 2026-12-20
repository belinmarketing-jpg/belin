import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import catalog from '../data/public-catalog.json' with {type:'json'};
import feed from '../public/catalog.json' with {type:'json'};
import {serviceDisplay} from '../public/assets/service-display.mjs';
import {offerData,comparisonHTML,planCards} from '../public/assets/service-comparison.mjs';
import {publishedService,storePublishedPrice} from '../lib/catalog-prices.mjs';

const rows=catalog.services.map(serviceDisplay);
const replace=(id,change)=>rows.map(x=>x.id===id?{...x,...change}:x);
const original={
  1:["50 500 ₽","49 000 ₽"],
  2:["106 000 ₽","99 000 ₽"],
  3:["143 500 ₽","135 000 ₽"],
  4:["212 000 ₽","139 000 ₽"],
  5:["276 000 ₽","215 000 ₽"],
  41:["59 500 — 55 500 ₽","44 000 ₽"],
  42:["49 500 ₽","39 000 ₽"],
  43:["57 500 ₽","49 000 ₽"],
  44:["85 500 ₽","79 000 ₽"],
  46:["154 000 ₽","135 000 ₽"],
  52:["65 000 ₽ / мес","57 000 ₽ / мес"]
};
const oldRow=id=>({...catalog.services.find(x=>x.id===id),price:original[id][0],created_at:'2026-10-10T18:40:34.9987+00:00'});

test('Reviewed prices cover only the eleven exact source records and never increase',()=>{
  const values=s=>s.split('₽')[0].split(' — ').map(n=>Number(n.replace(/\D/g,'')));
  for(const [key,[prev,next]] of Object.entries(original)){
    const id=Number(key),old=oldRow(id);
    assert.ok(values(prev).every(n=>n>values(next)[0]));
    assert.deepEqual(publishedService(old),{...old,price:next});
    assert.equal(publishedService(old,true).storedPrice,prev);
    for(const patch of [{price:next},{price:'100 ₽'},{price_note:'особые условия'},{title:'Другое'},{category:'Другое'},{published:false},{created_at:''}]){
      const changed={...old,...patch};
      assert.equal(publishedService(changed),changed);
    }
  }
  assert.equal(Object.keys(original).length,11);
  for(const row of catalog.services)assert.equal(publishedService(row),row);
});

test('Admin sync only changes the exact old price, a racing edit is preserved',async()=>{
  let originalRow=oldRow(41);
  const db={from(table){
    assert.equal(table,'services');
    const clauses=[];
    return {
      update(changes){assert.deepEqual(changes,{price:'44 000 ₽'});this.changes=changes;return this},
      eq(k,v){clauses.push([k,v]);return this},
      select(fields){assert.equal(fields,'id,price');return this},
      async maybeSingle(){
        if (!clauses.every(([k,v])=>originalRow[k]===v))return {data:null};
        originalRow={...originalRow,...this.changes};return {data:originalRow};
      }
    };
  }};
  assert.equal(await storePublishedPrice(db,41,'100 ₽'),false);
  assert.equal(await storePublishedPrice(db,71,'44 000 ₽'),false);
  assert.equal(await storePublishedPrice(db,41,'44 000 ₽'),true);
  assert.deepEqual(originalRow,{...oldRow(41),price:'44 000 ₽'});
  assert.equal(await storePublishedPrice(db,41,'44 000 ₽'),false);
  originalRow={...oldRow(41),price:'40 000 ₽'};
  assert.equal(await storePublishedPrice(db,41,'44 000 ₽'),false);
  assert.equal(originalRow.price,'40 000 ₽');
});

test('Export uses current public services and price formatting',()=>{
  assert.equal(feed.discount,0);
  assert.deepEqual(feed.items,rows.map(({id,title:name,category,price,description})=>({id,name,category,price,description})));
});

test('Branding savings and per-item amounts follow live offers only',()=>{
  const offers=offerData(rows);
  assert.equal(offers.notes.get(44).value,'Выгода 14 000 ₽');
  assert.equal(offers.notes.get(44).detail,'По отдельности 93 000 ₽');
  assert.equal(offerData(replace(41,{price:'42 000 ₽'})).notes.get(44).value,'Выгода 12 000 ₽');
  for(const patch of [{published:false},{price:'от 45 000 ₽'},{price:'25 000 ₽'},{title:'Рестайлинг'},{price_note:'Без правок'}]){
    assert.equal(offerData(replace(41,patch)).notes.has(44),false);
  }
  assert.deepEqual([46,47,48].map(id=>offers.notes.get(id).value),['13 500 ₽ за элемент','9 700 ₽ за элемент','7 750 ₽ за элемент']);
  assert.equal(planCards(offerData(replace(41,{published:false})),'brand'),'');
});

test('All comparison links prefill the actual service and respect the monthly unit',()=>{
  const offers=offerData(rows);
  for(const key of ['tilda','sites','brand','identity','seo']){
    const d=parseHTML(comparisonHTML(offers,key)).document;
    assert.equal(d.querySelectorAll('article').length,3);
    assert.equal(d.querySelector('[aria-pressed=true]').dataset.compare,key);
    for(const article of d.querySelectorAll('article')){
      const row=offers.valid.get(Number(article.dataset.plan));
      assert.equal(article.querySelector('.plan-price strong').textContent,row.price.replace(' в месяц',''));
      assert.equal(article.querySelector('.plan-price small')?.textContent,key==='seo'?'в месяц':undefined);
      assert.equal(new URL(article.querySelector('a').getAttribute('href'),'https://belin.su').searchParams.get('service'),row.title);
    }
  }
  const escaped=comparisonHTML(offerData(replace(44,{price:'<script>unsafe</script>'})),'brand');
  assert(!escaped.includes('<script>'));
});
