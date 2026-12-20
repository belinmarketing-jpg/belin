import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {parseHTML} from 'linkedom';
import {edition,readJournal,writeJournal,normalizeArticle,journalRow,pathFor,topics} from '../lib/journal.mjs';
import {journalHTML,rss} from '../lib/journal-html.mjs';
import {sitemap} from '../lib/portfolio-html.mjs';
import {collection} from '../lib/portfolio.mjs';
import {renderJournal,handler} from '../netlify/functions/journal.mjs';

const {articles}=edition(),first=articles[0];
const site='https://belin.su',page=(path,items=articles,httpMethod='GET')=>renderJournal({path,httpMethod},items);
const conflict=e=>e.journalStatus===409;

test('journal renders complete HTML and navigation without JavaScript',async()=>{
 assert.equal(topics.length,8);
 assert.equal(articles.length,3);
 const paths=['/blog',...articles.map(pathFor)];
 for(const article of articles)assert.equal(normalizeArticle(article,true).slug,article.slug);
 for(const [i,path] of paths.entries()){
   const {statusCode,headers,body}=page(path);
   assert.equal(statusCode,200);
   assert.equal(headers['X-Robots-Tag'],undefined);
   const {document:d}=parseHTML(body);
   assert.equal(d.querySelectorAll('h1').length,1);
   assert.equal(d.querySelector('link[rel=canonical]').getAttribute('href'),site+path);
   assert.equal(d.querySelector('meta[property="og:url"]').getAttribute('content'),site+path);
   assert.equal(d.querySelector('.mast .brand img').getAttribute('src'),'/assets/journal/wordmark.svg');
   const graph=JSON.parse(d.querySelector('[type="application/ld+json"]').textContent)['@graph'];
   assert.deepEqual(graph.map(n=>n['@type']),['BreadcrumbList',i?'BlogPosting':'Blog']);
   assert.equal(graph[1].url,site+path);
   assert.ok(sitemap([],articles).includes('<loc>'+site+path+'</loc>'));
   const ids=[...d.querySelectorAll('[id]')].map(e=>e.id);
   assert.equal(ids.length,new Set(ids).size);
   for(const a of d.querySelectorAll('a[href^="#"]'))assert.ok(ids.includes(a.getAttribute('href').slice(1)),path+a.getAttribute('href'));
   for(const el of d.querySelectorAll('img,link[rel=stylesheet],script[src]')){
     const asset=el.getAttribute('src')||el.getAttribute('href');
     if(asset.startsWith('/'))await access(new URL('../public'+asset,import.meta.url));
     if(el.localName==='img')assert.ok(el.hasAttribute('alt')&&el.hasAttribute('width')&&el.hasAttribute('height'));
   }
   if(i){
     assert.ok(d.querySelector('.reader #interactive'));
     assert.equal(d.querySelector('h1').textContent,articles[i-1].title);
     assert.equal(d.querySelectorAll('.side a[href^="#part-"]').length,d.querySelectorAll('h2[id^=part-]').length);
   }else{
     assert.equal(d.querySelectorAll('[data-story]').length,3);
     assert.match(d.querySelector('.feature').getAttribute('data-search'),/магазин/);
   }
 }
});

test('feed, HEAD, alternate function path, empty issue, missing stories and methods',async()=>{
 const feed=page('/blog/feed.xml');
 assert.equal(feed.statusCode,200);
 assert.equal(feed.body.split('<item>').length-1,3);
 assert.match(feed.headers['Content-Type'],/^application\/rss\+xml/);
 assert.equal(page('/blog',articles,'HEAD').body,'');
 assert.equal(page('/.netlify/functions/journal/'+first.slug+'/').body,page(pathFor(first)).body);
 assert.match(page('/blog',[]).body,/Готовим новые публикации/);
 for(const path of ['/blog/hidden','/blog/preview','/blog/one/two','/bad']){
   const res=page(path);
   assert.equal(res.statusCode,404);
   assert.equal(res.headers['X-Robots-Tag'],'noindex');
   assert.doesNotMatch(res.body,/rel="canonical"/);
 }
 assert.equal((await handler({httpMethod:'POST'})).statusCode,405);
});

test('only approved paths and image sources, plain text editor markup, non-indexable preview',()=>{
 for(const bad of [{slug:'../x'},{slug:'admin'},{slug:'x?y'},{cover:'https://example.org/a.jpg'},{ctaURL:'//example.org'},{body:'[a](javascript:alert)'},{body:'![alt](https://example.org/image.webp)'},{widget:'<div>'}]){
   assert.throws(()=>normalizeArticle({...first,...bad}),e=>e.journalStatus===400);
 }
 assert.throws(()=>normalizeArticle({...first,body:'Только вводная'},true));
 assert.throws(()=>normalizeArticle({...first,widget:'platform',body:'## Первый раздел'},true),/практикума/);
 const title='</script><script>alert(1)</script>',row={...first,title,body:'## <b>Текст</b>\n'+title+'\n[Скрытый](/blog/no-such-page)'};
 const body=journalHTML([row],row.slug);
 assert.ok(!body.includes(title));
 assert.doesNotMatch(body,/href="\/blog\/no-such-page"/);
 const {document:d}=parseHTML(body);
 assert.equal(d.querySelector('h1').textContent,title);
 assert.equal(JSON.parse(d.querySelector('[type="application/ld+json"]').textContent)['@graph'][1].headline,title);
 assert.doesNotMatch(rss([row]),/<script>/);
 const preview=journalHTML([], '', row);
 assert.match(preview,/noindex,nofollow/);
 assert.doesNotMatch(preview,/rel="canonical"/);
});

test('journal revisions in the real projects schema isolate drafts and guard public URLs and concurrent changes',async t=>{
 const pg=new PGlite();
 t.after(()=>pg.close());
 const source=await readFile(new URL('../supabase/schema.sql',import.meta.url),'utf8');
 await pg.exec(source.split('\n').find(l=>l.startsWith('create table if not exists public.projects ')));
 await pg.exec("insert into projects(title,published) values('existing',true),('private',false)");
 const sql=async(q,args=[])=>({data:(await pg.query(q,args)).rows.map(r=>({...r,id:Number(r.id)}))});
 const db={from(table){
   assert.equal(table,'projects');return {
     select:()=>({eq:(field,id)=>{assert.equal(field,'id');assert.equal(id,journalRow);return {maybeSingle:async()=>({data:(await sql('select * from projects where id=$1',[id])).data[0]})}}}),
     insert:r=>({select:()=>sql('insert into projects(id,title,description,sort,published) values ($1,$2,$3,$4,$5) returning id',[r.id,r.title,r.description,r.sort,r.published])}),
     update(r){
       const filters=[];
       return {eq(k,v){filters.push([k,v]);return this},select(){
         assert.deepEqual(filters.map(x=>x[0]),['id','title','published','sort']);
         return sql('update projects set description=$1,sort=$2,published=$3 where id=$4 and title=$5 and published=$6 and sort=$7 returning id',[r.description,r.sort,r.published,...filters.map(x=>x[1])]);
       }};
     }
   };
 }};
 const item={...first,slug:'test-page',title:'Тестовая публикация',widget:''};
 const outputs=async()=>{
   const a=(await readJournal(db)).articles;
   return [sitemap([],a),rss(a),page('/blog',a).body,...a.map(x=>page(pathFor(x),a).body)].join('\n');
 };
 const oldRows=(await sql('select * from projects order by id')).data;
 const {id}=await writeJournal(db,{action:'draft',version:0,item});
 assert.ok(!(await outputs()).includes(item.slug));
 await assert.rejects(writeJournal(db,{action:'publish',version:0,item,id}),conflict);
 await assert.rejects(writeJournal(db,{action:'draft',version:1,item}),conflict);
 await writeJournal(db,{action:'publish',version:1,id,item});
 const original=(await readJournal(db)).articles.find(a=>a.id===id);
 assert.ok((await outputs()).includes(item.slug));
 const edited={...item,title:'Правка из закрытой редакции',body:'## Тест\nотдельноеслово'};
 await writeJournal(db,{action:'draft',version:2,id,item:edited});
 assert.doesNotMatch(await outputs(),/отдельноеслово|закрытой редакции/);
 assert.ok((await outputs()).includes(item.title));
 await assert.rejects(writeJournal(db,{action:'publish',version:3,id,item:{...edited,slug:'other'}}),/менять адрес/);
 await writeJournal(db,{action:'withdraw',version:3,id});
 const current=await readJournal(db);
 assert.equal(current.entries.find(a=>a.id===id).draft.title,edited.title);
 assert.ok(!(await outputs()).includes(item.slug));
 assert.equal(page(pathFor(item),current.articles).statusCode,404);
 await writeJournal(db,{action:'publish',version:4,id,item:edited});
 assert.equal((await readJournal(db)).articles.find(a=>a.id===id).publishedAt,original.publishedAt);
 await writeJournal(db,{action:'withdraw',version:5,id:first.id});
 assert.ok(!(await outputs()).includes(pathFor(first)));
 const rows=(await sql('select * from projects order by id')).data;
 assert.equal(rows.find(x=>x.id===journalRow).published,false);
 assert.deepEqual(rows.filter(x=>x.id!==journalRow),oldRows);
 assert.deepEqual(collection(rows),collection(oldRows));
 await pg.exec("update projects set title='different' where id="+journalRow);
 await assert.rejects(readJournal(db),/Unexpected journal revision/);
});
