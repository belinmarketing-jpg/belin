import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
const root=new URL('../',import.meta.url);
test('public HTML has canonical URLs, unique metadata and parseable structured data before JavaScript',async()=>{
 const titles=new Set();
 for(const [path,url] of [['index.html','/'],['services.html','/services'],['services/ecommerce.html','/services/ecommerce'],['templates.html','/templates'],['templates/clean/index.html','/templates/clean/'],['templates/proem/index.html','/templates/proem/'],['templates/hod/index.html','/templates/hod/'],['templates/krug/index.html','/templates/krug/'],['templates/mimoza/index.html','/templates/mimoza/'],['templates/dubl/index.html','/templates/dubl/'],['templates/ritm/index.html','/templates/ritm/'],['templates/smena/index.html','/templates/smena/'],['templates/kontur/index.html','/templates/kontur/'],['templates/krut/index.html','/templates/krut/'],['templates/zheltok/index.html','/templates/zheltok/'],['templates/potok/index.html','/templates/potok/'],['templates/faza/index.html','/templates/faza/'],['templates/luch/index.html','/templates/luch/'],['templates/takt/index.html','/templates/takt/'],['templates/bort/index.html','/templates/bort/']]){
  const {document}=parseHTML(await readFile(new URL('public/'+path,root),'utf8'));
  assert.equal(document.querySelectorAll('h1').length,1);
  assert.equal(document.querySelector('link[rel=canonical]').getAttribute('href'),'https://belin.su'+url);
  assert.ok(document.querySelector('meta[name=description]').getAttribute('content').length>60);
  assert.ok(!titles.has(document.title));titles.add(document.title);
  const schema=JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(schema['@context'],'https://schema.org');assert.ok(schema['@graph'].some(x=>x['@type']==='Organization'));
  assert.ok(document.querySelector('header a[href="/templates"]'));
 }
});
test('catalog content and product links are present in raw HTML, with no JS or database round trip required',async()=>{
 const catalog=JSON.parse(await readFile(new URL('data/public-catalog.json',root),'utf8'));
 const {document}=parseHTML(await readFile(new URL('public/services.html',root),'utf8'));
 assert.ok(catalog.services.length>0);assert.equal(document.querySelectorAll('#catalog-grid .catalog-card').length,catalog.services.length);
 const template=parseHTML(await readFile(new URL('public/templates.html',root),'utf8')).document;
 assert.ok(template.querySelector('#template-grid a[href="/templates/clean/"]'));
});
test('hashed CSS and responsive hero assets exist; private app pages stay noindex',async()=>{
 const {document}=parseHTML(await readFile(new URL('public/index.html',root),'utf8'));
 const css=document.querySelector('link[rel=stylesheet]').getAttribute('href');assert.match(css,/\/assets\/optimized\/home-[a-f0-9]+\.css$/);
 assert.ok((await stat(new URL('public'+css,root))).size>0);
 const image=document.querySelector('.form-3d img');assert.match(image.getAttribute('srcset'),/480w.*900w/);assert.equal(image.getAttribute('fetchpriority'),'high');
 for(const path of ['login/index.html','login/reset/index.html','dashboard/index.html','dashboard/editor/index.html']){
  const d=parseHTML(await readFile(new URL('public/'+path,root),'utf8')).document;assert.match(d.querySelector('meta[name=robots]').getAttribute('content'),/noindex/);
 }
});
