import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {render,normalizeContent,defaults,validatePublication} from '../public/assets/zheltok.mjs';
test('Cafe demo cannot submit orders and matches renderer',()=>{
 const html=render(defaults,{demo:true});
 assert.equal(readFileSync('public/templates/zheltok/demo/index.html','utf8').trim(),html.trim());
 const {document}=parseHTML(html);
 assert.equal(document.querySelector('form,a[href^="mailto:"],a[href^="tel:"]'),null);
 assert.equal(document.querySelectorAll('#menu article').length,6);
 assert.ok(document.querySelector('meta[name=robots]').content.includes('noindex'));
 assert.throws(()=>validatePublication(defaults));
});
test('Cafe editor rejects invalid prices and protects dish text',()=>{
 for(const bad of [{price1:0},{price6:2.5},{guests:31},{guests:0},{cover:'javascript:void(0)'}])assert.throws(()=>normalizeContent(bad));
 const html=render({price2:525,item2:'<test>'},{preview:true});
 assert.match(html,/data-price="525"/);
 assert.match(html,/&lt;test&gt;/);
});
test('Cafe landing page is discoverable in rendered services HTML and links back',()=>{
 const doc=f=>parseHTML(readFileSync('public/'+f,'utf8')).document;
 assert.ok(doc('services.html').querySelector('#directions a[href="/templates/zheltok/"]'));
 const page=doc('templates/zheltok/index.html');
 for(const url of ['/services#directions','/services/ecommerce','/templates/zheltok/demo/'])assert.ok(page.querySelector('main a[href="'+url+'"]'));
 assert.doesNotMatch(page.title,/фотостудии/);
});
