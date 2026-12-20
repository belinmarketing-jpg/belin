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
     select:()=>({neq:(field,id)=>{assert.equal(field,'id');return {order:()=>sql('select * from projects where id<>$1 order by id',[id])}}}),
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
 assert.deepEqual(api.filter(x=>x.featured).map(x=>x.slug),['inzheks','people','scanplan','warehouse-saas']);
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

test('Inzheks leads with eight real product screens while the storefront is closed',()=>{
 const projects=summaries(seed.visible);
 const shop=projects[0],kris=projects.find(c=>c.slug==='kris-clean');
 assert.equal(shop.slug,'inzheks');
 assert.equal(kris.featured,false);
 assert.equal(result(kris.url).statusCode,200);
 const {document:d}=parseHTML(result(shop.url).body);
 assert.equal(d.querySelectorAll('[data-zoom]').length,8);
 assert.match(d.querySelector('.pf-imac .pf-display').getAttribute('src'),/inzheks-desktop/);
 assert.match(d.querySelector('.pf-iphone .pf-display').getAttribute('src'),/inzheks-mobile/);
 assert.equal(d.querySelectorAll('a[href^="https://inzheks.ru"]').length,0);
 assert.ok(d.querySelector('.pf-final p').textContent.includes('корзину'));
});
test('MindShift computes linked hourly, shift, team and pay totals from the example only',()=>{
 const page=result('/cases/warehouse-saas').body;
 const {document:d}=parseHTML(page);
 assert.doesNotMatch(page,/outline-106|\.netlify\.app|type="password"|<iframe/i);
 assert.equal(d.querySelectorAll('.ms-card').length,2);
 assert.equal(d.querySelectorAll('.ms-card [data-panel]').length,6);
 const data=JSON.parse(d.querySelector('[data-frames]').textContent);
 assert.equal(data.length,6);
 let sum=0;
 for(const [index,frame] of data.entries()){
    sum+=frame.units;
    const plan=(index+1)*50;
    assert.equal(frame.total,sum);
    assert.equal(frame.personal,Math.round(sum*100/plan));
    assert.equal(frame.percent,frame.units*2);
    assert.equal(frame.team,Math.round(frame.values.teamTotal*100/(plan*4)));
    assert.equal(frame.values.pay.replace(/\D/g,''),String(sum*20));
    assert.equal(frame.values.met+frame.values.below,4);
    assert.equal(new Set(frame.lines).size,2);
    assert.equal(frame.replies.length,2);
    for(const node of d.querySelectorAll('[data-value]'))assert.ok(Object.hasOwn(frame.values,node.dataset.value));
 }
 const chosen=data[Number(d.querySelector('.shift-demo').dataset.start)];
 assert.deepEqual([chosen.units,chosen.percent,chosen.personal,chosen.team],[32,64,91,98]);
});
test('The case reader switches hours, roles, tabs and advice locally and can reset the example',async()=>{
 const {window,document:d}=parseHTML(result('/cases/warehouse-saas').body);
 const url=new URL('https://belin.su/cases/warehouse-saas');
 const run=await readFile(new URL('assets/portfolio.js',root),'utf8');
 const {runInNewContext}=await import('node:vm');
 runInNewContext(run,{document:d,window,location:url,URLSearchParams,URL});
 const one=s=>d.querySelector(s),click=s=>one(s).click();
 const first=one('[data-quote]').textContent;
 click('[data-cabinet="lead"]');
 assert.equal(one('.ms-roles').dataset.show,'lead');
 click('[data-role="lead"] [data-tab="2"]');
 assert.equal(one('[data-role="lead"] [data-panel="2"]').hidden,false);
 click('[data-tone="1"]');assert.notEqual(one('[data-quote]').textContent,first);
 click('[data-reply="0"]');const reply=one('[data-follow]').textContent;
 assert.ok(reply.length>20);
 click('[data-reply="1"]');assert.notEqual(one('[data-follow]').textContent,reply);
 click('.ms-bars [data-at="3"]');assert.equal(one('[data-follow]').textContent,'');
 assert.equal(one('[data-value="total"]').textContent,'183');
 assert.equal(one('[data-value="team"]').textContent,'99%');
 assert.equal(one('[data-value="percent"]').textContent,'92%');
 click('[data-reset]');assert.equal(one('[data-quote]').textContent,first);
 assert.equal(one('.ms-roles').dataset.show,'worker');
 assert.equal(one('[data-role="lead"] [data-panel="2"]').hidden,true);
});

test('Both adapted mobile prototypes have four views and match the selected hour without sign-in or storage',async()=>{
 const {renderCabinet,createSession}=await import('../public/assets/mindshift-cabinets.mjs');
 const {shiftFrames}=await import('../lib/shift-demo.mjs');
 const {document:d}=parseHTML(result('/cases/warehouse-saas').body);
 for(const role of ['worker','lead'])assert.equal(d.querySelector('.ms-opens [data-prototype="'+role+'"]').getAttribute('href'),'/cases/warehouse-saas#'+role);
 const session=createSession();
 const login=renderCabinet('worker',0,shiftFrames[0],0,session);
 assert.doesNotMatch(login,/<input|<form|type="password"/);
 assert.match(login,/data-enter/);
 session.signedIn=true;
 session.talks.add(0);session.goals.set(0,1);
 for(const frame of shiftFrames){
   for(const role of ['worker','lead'])for(let tab=0;tab<4;tab++){
     const body=renderCabinet(role,tab,frame,1,session);
     const doc=parseHTML(body).document;
     assert.equal(doc.querySelectorAll('nav button').length,4);
     assert.equal(doc.querySelector('nav [aria-pressed=true]').dataset.screen,String(tab));
     assert.ok(body.includes(frame.values.hour));
     assert.doesNotMatch(body,/undefined|NaN|https?:|<form|<input|<iframe/);
     if(role==='lead'&&tab===1)assert.equal(doc.querySelectorAll('[data-employee]').length,4);
     if(role==='lead'&&tab===2)assert.ok(body.includes(frame.lines[1]));
     if(role==='worker'&&tab===2)assert.ok(body.includes(frame.values.pay));
   }
 }
 const module=await readFile(new URL('assets/mindshift-cabinets.mjs',root),'utf8');
 assert.doesNotMatch(module,/fetch\(|localStorage|sessionStorage|document\.cookie|XMLHttpRequest|netlify\.app/);
});
