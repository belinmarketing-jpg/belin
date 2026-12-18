import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {stat, readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {collection,normalize,savePortfolio,readPortfolio,summaries,url,journalId} from '../lib/portfolio.mjs';
import {respond} from '../netlify/functions/cases.mjs';
import {html} from '../lib/portfolio-html.mjs';
const seed=collection([]), first=seed.visible[0],root=new URL('../public/',import.meta.url);
const result=(path,items=seed.visible)=>respond({path,httpMethod:'GET'},items);
test('All case routes are server rendered, uniquely described, accessible, and have real local assets',async()=>{
 const titles=new Set(),descriptions=new Set(),unique=new Set();
 const map=result('/sitemap.xml');
 assert.equal(map.statusCode,200);assert.equal(result('/.netlify/functions/cases/_map.xml').body,map.body);
 const original=await readFile(new URL('sitemap.xml',root),'utf8');
 for(const m of original.matchAll(/<loc>.+?<\/loc>/g))assert.ok(map.body.includes(m[0]));
 assert.equal(result('/cases/unknown').statusCode,404);
 assert.equal(result('/cases/kadro/missing').statusCode,404);
 assert.equal(result('/cases/').statusCode,200);
 assert.equal(result('/.netlify/functions/cases/kadro').statusCode,200);
 for(const c of [null,...seed.visible]){
   if(c)normalize(c,c.id);
   const path=c?'/cases/'+c.slug:'/cases';
   const page=result(path);
   assert.equal(page.statusCode,200);assert.ok(map.body.includes('https://belin.su'+path+'</loc>'));
   const {document:d}=parseHTML(page.body);
   assert.equal(d.querySelectorAll('h1').length,1);assert.equal(d.querySelector('[rel="canonical"]').getAttribute('href'),'https://belin.su'+path);
   assert.ok(!titles.has(d.title));titles.add(d.title);
   const description=d.querySelector('meta[name=description]').getAttribute('content');
   assert.ok(description.length>40&&!descriptions.has(description));descriptions.add(description);
   assert.ok(d.querySelector('meta[property="og:image"]').getAttribute('content').startsWith('https://belin.su/'));
   assert.equal(JSON.parse(d.querySelector('[type="application/ld+json"]').textContent)['@type'],c?'CreativeWork':'CollectionPage');
   if(c)assert.ok(d.querySelector('.pf-next'));else assert.equal(d.querySelectorAll('.pf-card').length,seed.visible.length);
   for(const img of d.querySelectorAll('img[src]')){
     assert.ok(img.hasAttribute('alt'));unique.add(img.getAttribute('src'));
   }
 }
 for(const src of unique)assert.ok((await stat(new URL(src.slice(1),root))).size>0);
});
test('drafts, editor notes and journal never appear in portfolio, sitemap or summaries',()=>{
 const rows=[{id:15,title:'private-client',description:'client-only',published:false}];
 const model=collection(rows);
 const output=[result('/cases',model.visible).body,result('/sitemap.xml',model.visible).body,JSON.stringify(summaries(model.visible))].join('');
 assert.doesNotMatch(output,/private-client|client-only|outline-|VECTRA|BRIGADA|editor-note/);
 assert.equal(result('/cases/project-15',model.visible).statusCode,404);
 assert.equal(model.entries.length,seed.entries.length+1);
 assert.throws(()=>collection([{id:journalId,published:true,title:'conflict'}]));
 assert.ok(!html([], '',{...first,notes:'editor-note'}).includes('editor-note'));
});
test('unsafe links, markup, invalid slugs and empty publications are rejected or escaped',()=>{
 for(const bad of ['//example.com','/\\other','javascript:alert(1)','data:text/html,test','https://p:q@bad.com'])assert.throws(()=>url(bad));
 for(const slug of ['a//b','ab%20cd','q?bad','test#1','..','admin/private'])assert.throws(()=>normalize({...first,slug},first.id));
 assert.throws(()=>normalize({...first,blocks:[]},first.id));
 const attack='</script><script>alert(1)</script>';
 const c=normalize({...first,title:attack,client:attack,summary:attack,seoTitle:attack,seoDescription:attack},first.id);
 const page=html([c],c.slug);
 assert.ok(!page.includes(attack));
 JSON.parse(parseHTML(page).document.querySelector('[type="application/ld+json"]').textContent);
});
test('real projects schema supports guarded revisions, add, publish, reorder, unpublish and deletion without mutating unrelated rows',async t=>{
 const pg=new PGlite();
 t.after(()=>pg.close());
 const source=await readFile(new URL('../supabase/schema.sql',import.meta.url),'utf8');
 await pg.exec(source.split('\n').find(l=>l.startsWith('create table if not exists public.projects ')));
 await pg.exec("insert into projects(title,published) values('existing',true),('private',false)");
 const sql=async(q,args=[])=>({data:(await pg.query(q,args)).rows.map(r=>({...r,id:Number(r.id)}))});
 const db={from(table){
   assert.equal(table,'projects');return {
     select:()=>({order:()=>sql('select * from projects order by id')}),
     insert:r=>({select:()=>sql('insert into projects(id,title,description,sort,published) values ($1,$2,$3,$4,$5) returning id',[r.id,r.title,r.description,r.sort,r.published])}),
     update(r){
       const filters=[];
       return {eq(k,v){filters.push([k,v]);return this},select(){
         assert.deepEqual(filters.map(x=>x[0]),['id','title','published','sort']);
         return sql('update projects set description=$1,sort=$2,published=$3 where id=$4 and title=$5 and published=$6 and sort=$7 returning id',[r.description,r.sort,r.published,...filters.map(x=>x[1])])
       }};
     }
   };
 }};
 const draft={...first,slug:'a-new-test',client:'Editor test',sort:-20,published:false,notes:'private note'};
 await assert.rejects(savePortfolio(db,{version:0,id:'outline-106',item:{...draft,published:true}}),e=>e.caseStatus===403);
 const {id}=await savePortfolio(db,{version:0,item:draft});
 assert.ok(!(await readPortfolio(db)).visible.some(x=>x.id===id));
 await assert.rejects(savePortfolio(db,{version:0,id,item:draft}),e=>e.caseStatus===409);
 await assert.rejects(savePortfolio(db,{version:1,item:first}),e=>e.caseStatus===409);
 await savePortfolio(db,{version:1,id,item:{...draft,published:true}});
 const model=await readPortfolio(db);
 assert.equal(model.visible[0].id,id);assert.ok(!('notes' in model.visible[0]));
 assert.ok(result('/sitemap.xml',model.visible).body.includes(draft.slug));
 await savePortfolio(db,{version:2,id:first.id,item:{...first,published:false}});
 assert.equal(result('/cases/'+first.slug,(await readPortfolio(db)).visible).statusCode,404);
 await assert.rejects(savePortfolio(db,{version:3,id},true));
 await savePortfolio(db,{version:3,id,confirm:true},true);
 await savePortfolio(db,{version:4,id:first.id,confirm:true},true);
 const end=await readPortfolio(db);assert.equal(end.version,5);
 assert.ok(!end.entries.some(c=>[first.id,id].includes(c.id)));
 assert.deepEqual((await sql('select title,published from projects where id>0 order by id')).data.map(r=>[r.title,r.published]),[['existing',true],['private',false]]);
 assert.equal((await sql('select published from projects where id=$1',[journalId])).data[0].published,false);
});
test('case writes, preview and asset upload require an authenticated admin',async t=>{
 const keys=['SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'];
 const old=keys.map(k=>process.env[k]);keys.forEach((k,i)=>process.env[k]=i?'testing':'https://example.test');
 t.after(()=>keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]}));
 const {handler}=await import('../netlify/functions/api.mjs');
 for(const path of ['/api/admin/cases','/api/admin/cases/preview','/api/admin/cases/upload']){
   const response=await handler({httpMethod:'POST',path,headers:{},body:'{}'});
   assert.equal(response.statusCode,401);
 }
});
test('Reviewed portfolio shows independent concepts and keeps the paths storyboard private',()=>{
 const draft=seed.entries.find(x=>x.id==='outline-106');
 assert.equal(draft.published,false);
 assert.match(html([],'',normalize({...draft,theme:'paths'},'preview',true)),/class="pf-paths"/);
 for(const x of ['clean','sloy','rosa']){
  const c=seed.visible.find(c=>c.slug===x);
  assert.equal(c.kind,'Концепт');
  assert.doesNotMatch([c.client,c.title,c.summary,c.result,JSON.stringify(c.blocks)].join(' '),/BELIN (?:Clean|Templates|СЛОЙ|РОСА)/i);
 }
 for(const c of seed.visible)assert.equal(c.blocks.filter(x=>x.type==='steps').length,1);
 const live=[JSON.stringify(summaries(seed.visible)),result('/sitemap.xml').body,result('/cases').body].join('');
 assert.doesNotMatch(live,/outline-106|belin-studio|belin-templates/);
});
test('Public portfolio contains reviewed stories and keeps withdrawn and confidential records private',()=>{
 const api=summaries(seed.visible);
 assert.deepEqual(api.filter(x=>x.featured).map(x=>x.slug),['kris-clean','chvch','scanplan','warehouse-saas']);
 assert.equal(new Set(api.map(x=>x.slug)).size,api.length);
 for(const slug of ['belin-platform','belin-ai-free-search','belin-display','people','warehouse-saas']){
   assert.equal(api.filter(x=>x.slug===slug).length,1);
 }
 const publicCopy=[JSON.stringify(api),result('/cases').body,result('/sitemap.xml').body].join('');
 assert.doesNotMatch(publicCopy,/belin-merch|BELIN Wear|outline-106|Правовектор|BestChinaCars/i);
 assert.equal(result('/cases/belin-merch').statusCode,404);
 for(const id of ['outline-106','seed-belin-merch'])assert.equal(seed.entries.find(c=>c.id===id).published,false);
 const people=result('/cases/people').body;
 for(const link of ['https://pipl.works/','https://disk.yandex.ru/i/xk3x9yW7CzUyQQ','people-phone.webp','people-offer.webp','people-story.webp'])assert.ok(people.includes(link));
 const demo=result('/cases/warehouse-saas').body;
 assert.match(demo,/class="shift-demo"/);
 assert.doesNotMatch(demo,/outline-106|class="pf-paths"/);
});
