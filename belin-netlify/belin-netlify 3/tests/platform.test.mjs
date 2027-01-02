import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createPlatformHandler } from '../netlify/functions/platform.mjs';
import { defaults, normalizeContent } from '../public/assets/clean.mjs';

const id='11111111-1111-4111-8111-111111111111',owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const content=()=>({...structuredClone(defaults),company:'Клиент',phone:'+7 999 111-22-33',email:'owner@clean.test',operatorName:'ИП Клиент',privacyText:'Условия обработки персональных данных клиента. '.repeat(10).trim()});
const digest=value=>createHash('sha256').update(value).digest('hex');
function fixture(){
  const site={id,owner_id:owner,slug:'clean-'+id,status:'draft',template_key:'belin-clean',publication_enabled:true,content:content(),published_content:null};
  let user={id:owner},rpcError=null;const calls=[];
  const db={auth:{getUser:async token=>({data:{user:token==='valid'?user:null},error:null})},from(table){
    assert.equal(table,'customer_sites');const filters=[];let changes;
    const query={select(){return this},eq(key,value){filters.push([key,value]);return this},update(value){changes=value;calls.push({update:value});return this},async maybeSingle(){if(!filters.every(([key,value])=>site[key]===value))return {data:null,error:null};if(changes)Object.assign(site,changes);return {data:structuredClone(site),error:null}}};return query;
  },rpc:async(name,args)=>{calls.push({rpc:name,args});return {data:'lead-id',error:rpcError}}};
  const handler=createPlatformHandler({client:()=>db,env:{BELIN_PLATFORM_ENABLED:'true',SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'secret',LEAD_THROTTLE_SALT:'salt'},logger:{error(){}}});
  const event=(path,method='GET',body,token)=>({path:'/api/platform/'+path,httpMethod:method,headers:{host:'preview.test',origin:'https://preview.test','content-type':'application/json','x-nf-client-connection-ip':'192.0.2.1',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{})});
  return {site,calls,handler,event,setUser:value=>user=value,setRPCError:value=>rpcError=value};
}
test('server gates all routes by default',async()=>{
  const result=await createPlatformHandler({env:{},client:()=>{throw Error('Must not connect')}})({});assert.equal(result.statusCode,503);
});
test('only owner with entitlement can publish; publication is a separate escaped snapshot',async()=>{
  const f=fixture();const request=()=>f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:digest(JSON.stringify(normalizeContent(f.site.content)))},'valid'));
  assert.equal((await f.handler(f.event('sites/'+id+'/publish','POST'))).statusCode,401);
  f.setUser({id:'someone-else'});assert.equal((await request()).statusCode,404);
  f.setUser({id:owner});f.site.publication_enabled=false;assert.equal((await request()).statusCode,403);
  f.site.publication_enabled=true;assert.equal((await request()).statusCode,200);
  f.site.content.headline='Changed draft';
  const page=await f.handler(f.event('site/clean-'+id));assert.equal(page.statusCode,200);assert.ok(!page.body.includes('Changed draft'));assert.equal(page.headers['Cache-Control'],'no-store');
  for(const path of ['/s/clean-'+id,'/s/clean-'+id+'/privacy','/.netlify/functions/platform/site/clean-'+id]){
    const event=f.event('');event.path=path;assert.equal((await f.handler(event)).statusCode,200);
  }
  assert.ok(page.headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  f.site.status='draft';assert.equal((await f.handler(f.event('site/clean-'+id))).statusCode,404);
});
test('publish validates content and repeats ownership/entitlement guards on update',async()=>{
  const f=fixture();f.site.content.privacyText='';assert.equal((await f.handler(f.event('sites/'+id+'/publish','POST',{},'valid'))).statusCode,400);
  assert.equal(f.calls.length,0);
  const event=f.event('sites/'+id+'/publish','POST',{},'valid');event.headers.origin='https://attacker.test';assert.equal((await f.handler(event)).statusCode,403);
});
test('a stale editor cannot accidentally publish another window draft',async()=>{
  const f=fixture();const expectedDraftVersion=digest(JSON.stringify(normalizeContent(f.site.content)));f.site.content.headline='Another window';
  const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion},'valid'));
  assert.equal(result.statusCode,409);assert.equal(f.calls.length,0);assert.equal(f.site.published_content,null);
});
test('leads require published site, consent, current policy, valid input, and trusted IP',async()=>{
  const f=fixture(),path='sites/clean-'+id+'/leads';
  const body={name:'Анна',contact:'+7 999 000-00-00',message:'Уборка',consent:true,policyVersion:digest(f.site.content.privacyText)};
  const submit=value=>f.handler(f.event(path,'POST',value));
  assert.equal((await submit(body)).statusCode,404);
  f.site.status='published';f.site.published_content=structuredClone(f.site.content);
  assert.equal((await submit({...body,consent:'true'})).statusCode,400);
  assert.equal((await submit({...body,name:'x'.repeat(81)})).statusCode,400);
  assert.equal((await submit({...body,policyVersion:'stale'})).statusCode,409);
  let event=f.event(path,'POST',body);delete event.headers['x-nf-client-connection-ip'];assert.equal((await f.handler(event)).statusCode,503);
  event=f.event(path,'POST',body);event.headers.origin='null';assert.equal((await f.handler(event)).statusCode,403);
  assert.equal((await submit(body)).statusCode,201);
  const call=f.calls.find(x=>x.rpc);assert.equal(call.rpc,'accept_customer_lead');assert.equal(call.args.p_site_id,id);assert.equal(call.args.p_ip_hash,digest('salt|192.0.2.1'));assert.equal(call.args.p_privacy_text,f.site.content.privacyText);
  f.setRPCError({code:'P0001'});assert.equal((await submit(body)).statusCode,429);
  f.setRPCError({code:'P0002'});assert.equal((await submit(body)).statusCode,409);
  f.setRPCError({code:'XX000',message:'secret internal error'});const error=await submit(body);assert.equal(error.statusCode,500);assert.ok(!error.body.includes('secret'));
});
test('privacy renders escaped operator policy, method and body checks fail closed',async()=>{
  const f=fixture();f.site.status='published';f.site.published_content=content();f.site.published_content.operatorName='<script>bad</script>';
  const page=await f.handler(f.event('privacy/clean-'+id));assert.equal(page.statusCode,200);assert.ok(page.body.includes('&lt;script&gt;'));
  assert.equal((await f.handler(f.event('site/clean-'+id,'POST'))).statusCode,405);
  const event=f.event('sites/clean-'+id+'/leads','POST');event.body='{';assert.equal((await f.handler(event)).statusCode,400);
});

test('the known demonstration site is noindex even when served by a function rewrite',async()=>{
 const f=fixture(),demo='43ae3143-207f-47a3-8c33-f85584a19efd';f.site.id=demo;f.site.slug='clean-'+demo;f.site.status='published';f.site.published_content=content();
 for(const path of ['site/clean-'+demo,'privacy/clean-'+demo]){const page=await f.handler(f.event(path));assert.equal(page.statusCode,200);assert.equal(page.headers['X-Robots-Tag'],'noindex, nofollow')}
 const normal=fixture();normal.site.status='published';normal.site.published_content=content();assert.equal((await normal.handler(normal.event('site/clean-'+id))).headers['X-Robots-Tag'],undefined);
});

test('unregistered products cannot use a different template for publication, viewing or leads',async()=>{
 const f=fixture();
 f.site.template_key='other-product';f.site.status='published';f.site.published_content=content();
 assert.equal((await f.handler(f.event('site/clean-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('site/other-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+id+'/publish','POST',{},'valid'))).statusCode,400);
 assert.equal((await f.handler(f.event('sites/clean-'+id+'/leads','POST',{name:'Гость',contact:'example',message:'',consent:true}))).statusCode,404);
 assert.deepEqual(f.calls,[]);
});

test('renovation site publishes separately, with direct contact and no lead storage route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/proem.mjs');
 const url='proem-'+id;
 f.site.template_key='belin-proem';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',operatorName:'Тест',privacyText:'Текст политики. '.repeat(8),company:'Бюро ремонта'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Бюро ремонта/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.ok(page.headers['Content-Security-Policy'].includes("font-src 'self'"));
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/clean-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('workshop sites publish a per-owner copy without routing requests through Clean',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/hod.mjs');
 const url='hod-'+id;
 f.site.template_key='belin-hod';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Мастерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наш сервис'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наш сервис/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/proem-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('Krug customer publication uses the tyre renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/krug.mjs');
 const url='krug-'+id;
 f.site.template_key='belin-krug';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Мастерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наша мастерская'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наша мастерская/);assert.match(page.body,/\/templates\/krug\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('Mimoza customer publication uses the salon renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/mimoza.mjs');
 const url='mimoza-'+id;
 f.site.template_key='belin-mimoza';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Салон',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наш салон'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наш салон/);assert.match(page.body,/\/templates\/mimoza\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('Dubl customer publication uses the barbershop renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/dubl.mjs');
 const url='dubl-'+id;
 f.site.template_key='belin-dubl';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Барбершоп',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наш барбершоп'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наш барбершоп/);assert.match(page.body,/\/templates\/dubl\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('Bort customer publication uses the moving service renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/bort.mjs');
 const url='bort-'+id;
 f.site.template_key='belin-bort';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наш перевозчик'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наш перевозчик/);assert.match(page.body,/\/templates\/bort\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});

test('Takt customer publication uses the window renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/takt.mjs');
 const url='takt-'+id;
 f.site.template_key='belin-takt';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наши окна'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наши окна/);assert.match(page.body,/\/templates\/takt\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Luch customer publication uses the studio renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/luch.mjs');
 const url='luch-'+id;
 f.site.template_key='belin-luch';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Наша студия'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Наша студия/);assert.match(page.body,/\/templates\/luch\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Faza customer publication uses the electrical renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/faza.mjs');
 const url='faza-'+id;
 f.site.template_key='belin-faza';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Электрик'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Электрик/);assert.match(page.body,/\/templates\/faza\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Potok customer publication uses the plumbing renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/potok.mjs');
 const url='potok-'+id;
 f.site.template_key='belin-potok';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Сантехник'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Сантехник/);assert.match(page.body,/\/templates\/potok\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Zheltok customer publication uses the cafe renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/zheltok.mjs');
 const url='zheltok-'+id;
 f.site.template_key='belin-zheltok';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Кафетерий'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Кафетерий/);assert.match(page.body,/\/templates\/zheltok\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Krut customer publication uses the delivery renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/krut.mjs');
 const url='krut-'+id;
 f.site.template_key='belin-krut';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Пиццерия'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Пиццерия/);assert.match(page.body,/\/templates\/krut\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Kontur customer publication uses the house renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/kontur.mjs');
 const url='kontur-'+id;
 f.site.template_key='belin-kontur';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Строительство'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Строительство/);assert.match(page.body,/\/templates\/kontur\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Smena customer publication uses the rental renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/smena.mjs');
 const url='smena-'+id;
 f.site.template_key='belin-smena';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Прокат'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Прокат/);assert.match(page.body,/\/templates\/smena\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Ritm customer publication uses the cycle renderer and its own privacy route',async()=>{
 const f=fixture(),{defaults,normalizeContent}=await import('../public/assets/ritm.mjs');
 const url='ritm-'+id;
 f.site.template_key='belin-ritm';f.site.slug=null;
 f.site.content={...defaults,phone:'+7 (000) 000-00-00',email:'qa@example.invalid',address:'Диспетчерская',operatorName:'Проверка',privacyText:'Проверка настроек. '.repeat(8),company:'Велостудия'};
 const version=digest(JSON.stringify(normalizeContent(f.site.content)));
 const result=await f.handler(f.event('sites/'+id+'/publish','POST',{expectedDraftVersion:version},'valid'));
 assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).url,'/s/'+url);
 const page=await f.handler(f.event('site/'+url));
 assert.equal(page.statusCode,200);assert.match(page.body,/Велостудия/);assert.match(page.body,/\/templates\/ritm\/site\.js/);
 assert.match(page.body,/mailto:qa@example.invalid/);
 assert.equal((await f.handler(f.event('privacy/'+url))).statusCode,200);
 assert.equal((await f.handler(f.event('site/hod-'+id))).statusCode,404);
 assert.equal((await f.handler(f.event('sites/'+url+'/leads','POST',{}))).statusCode,404);
 assert.equal(f.calls.filter(c=>c.rpc).length,0);
});
test('Krut validates tariff bounds and escapes menu input',async()=>{
 const {normalizeContent,render}=await import('../public/assets/krut.mjs');
 for(const bad of [{minimum:1400,free:1300},{price1:-1},{price1:1.5},{fee2:5001},{pic2:'javascript:alert()'}])assert.throws(()=>normalizeContent(bad));
 assert.doesNotMatch(render({item1:'<svg onload=alert()>'},{demo:true}),/<svg onload|<form|mailto:/);
});
test('Kontur rejects invalid rates, unsafe images and unescaped markup in demo',async()=>{
 const {normalizeContent,render}=await import('../public/assets/kontur.mjs');
 for(const bad of [{rate:0},{finish:-1},{travel:10001},{deck:2.5},{cover:'javascript:alert()'}])assert.throws(()=>normalizeContent(bad));
 const html=render({shell:'<svg onload=alert()>'},{demo:true});
 assert.doesNotMatch(html,/<svg onload|mailto:|action=/);
 assert.match(html,/&lt;svg/);
});
test('Smena validates rental terms, deposit and menu text',async()=>{
 const {normalizeContent,render}=await import('../public/assets/smena.mjs');
 for(const bad of [{price1:0},{bond2:-1},{threshold:32},{threshold:1},{discount:51},{price3:2.5},{pic4:'javascript:alert()'}])assert.throws(()=>normalizeContent(bad));
 const html=render({item1:'<svg onload=alert()>'},{demo:true});
 assert.doesNotMatch(html,/<svg onload|mailto:|<form/);
 assert.match(html,/&lt;svg/);
});
test('Ritm guards times, prices and class descriptions',async()=>{
 const {normalizeContent,render}=await import('../public/assets/ritm.mjs');
 for(const bad of [{early:'25:00'},{late:'11:00'},{early:'08:67'},{four:0},{eight:2.5},{cover:'javascript:alert()'}])assert.throws(()=>normalizeContent(bad));
 const html=render({morning:'<svg onload=alert()>'},{demo:true});
 assert.doesNotMatch(html,/<svg onload|mailto:|<form/);
 assert.match(html,/&lt;svg/);
});
