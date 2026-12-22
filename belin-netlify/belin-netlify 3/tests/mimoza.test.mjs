import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateTerms} from '../public/assets/storefront.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';
import {defaults,render,intervals,normalizeContent,validatePublication,editorFields} from '../public/assets/mimoza.mjs';

const read=file=>readFile(new URL('../public/templates/mimoza/'+file,import.meta.url),'utf8');
const script=await read('site.js'),demo=await read('demo/index.html');
const slug='mimoza-11111111-1111-4111-8111-111111111111';
const customer={...defaults,company:'Тест',address:'Салон',email:'qa@example.invalid',phone:'+7 (000) 000-00-00',operatorName:'Тест',privacyText:'Текст для проверки. '.repeat(9)};

function planner(html=demo){
  const {document,window}=parseHTML(html);
  const el=sel=>document.querySelector(sel),all=sel=>[...document.querySelectorAll(sel)];
  el('#visit').showModal=()=>{el('#visit').open=true};
  el('#visit').close=()=>{el('#visit').open=false};
  let output,now=Date.parse('2026-12-22T06:00:00Z');
  class Clock extends Date{
    constructor(...args){super(...(args.length?args:[now]))}
    static now(){return now}
  }
  vm.runInNewContext(script,{document,window,Blob,TextEncoder,crypto,Date:Clock,setTimeout:fn=>fn(),
    URL:{createObjectURL:blob=>{output=blob;return 'blob:test'},revokeObjectURL(){}},
    fetch(){throw Error('The planner must work offline')}});
  const click=(...selectors)=>selectors.forEach(sel=>{
    const button=el(sel);assert.ok(button&&!button.disabled,sel);button.click();
  });
  const start=time=>{
    const slot=all('#slots button').find(b=>b.textContent===time);assert.ok(slot,time);slot.click();click('#next');
  };
  return {el,all,click,start,advance:hours=>{now+=hours*3600000},download:()=>output.text(),total:()=>Number(el('#total').textContent.replace(/\D/g,''))};
}

test('Mimoza demo, catalog, pricing, editor and registry stay aligned',async()=>{
  assert.equal(demo,render(defaults,{demo:true}));
  assert.doesNotMatch(demo,/mailto:|tel:|<form|\/api\/platform/);
  const {document}=parseHTML(demo);
  assert.match(document.querySelector('[name=robots]').content,/noindex/);
  assert.equal(document.querySelectorAll('[data-pick]').length,9);
  assert.equal(document.querySelectorAll('[data-person]').length,6);
  assert.ok(document.querySelector('a[href="/templates/mimoza/"]'));
  const tpl=mergeTemplates().find(x=>x.title==='Мимоза');
  assert.deepEqual(tpl.annual,templateTerms().annual);
  assert.equal(tpl.demo_url,'/templates/mimoza/demo/');
  assert.equal(tpl.category,'Салон красоты');
  assert.equal(siteTemplate('belin-mimoza'),templateForAddress(slug));
  assert.equal((await siteTemplate('belin-mimoza').load()).render,render);
  const fields=editorFields('services',(_,name)=>' '+name);
  for(const key of ['offset','annaTimes','cutMin','renewPrice','ritaDays'])assert.ok(fields.includes(' '+key));
});

test('one choice per service group, preselection, replacing, removing and clearing',()=>{
  const {click,total,el}=planner();
  click('[data-service=cut]');
  assert.equal(total(),2800);
  click('[data-pick=care]');
  assert.equal(total(),3200);
  click('[data-pick=care]');
  assert.ok(el('#next').disabled);
  click('#close','[data-person=maria]','[data-pick=style]','#next');
  assert.equal(el('[data-master=maria]').getAttribute('aria-pressed'),'true');
  click('#back','[data-tab=brows]','[data-pick=tint]');
  assert.equal(total(),3700);
  assert.equal(el('#duration').textContent,'1 ч 30 мин');
});

test('three services reorder around breaks, allow no gaps and export a tentative local visit in UTC',async()=>{
  const {el,all,click,start,total,download}=planner();
  click('[data-service=cut]','[data-tab=nails]','[data-pick=natural]','[data-tab=brows]','[data-pick=shape]','#next','[data-master=anna]','#next');
  assert.equal(all('#days button').length,7);
  assert.equal(total(),5700);
  assert.equal(el('#duration').textContent,'2 ч 45 мин');
  assert.ok(el('#next').disabled);
  assert.ok(!all('#slots button').some(x=>x.textContent==='12:15'));
  click('#days button:nth-child(2)');
  assert.equal(all('#slots button').length,0);
  assert.ok(el('#next').disabled);
  assert.match(el('#empty').textContent,/другую дату/);
  click('#days button:first-child');
  start('12:30');
  assert.deepEqual(all('#timeline small').map(x=>x.textContent),['12:30–13:30 · Елизавета','13:30–14:00 · Маргарита','14:00–15:15 · Анна']);
  click('#calendar');
  const file=await download(),event=file.replaceAll('\r\n ','');
  for(const line of file.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
  assert.match(event,/DTSTART:20261223T073000Z\r\nDTEND:20261223T101500Z/);
  assert.match(event,/STATUS:TENTATIVE/);
  assert.match(event,/Коррекция формы/);
  assert.doesNotMatch(event,/ATTENDEE|VALARM|ORGANIZER|METHOD:REQUEST/);
  click('#next');
  assert.match(await download(),/Итого — 5\s700 ₽ · 2 ч 45 мин\nДемонстрация\. Запись не создана\./);
  click('#back');
  assert.equal(el('#slots [aria-pressed=true]').textContent,'12:30');
  click('#next','#reset');
  assert.equal(total(),0);
  assert.ok(el('#next').disabled);
});

test('incompatible weekdays give no start time and can be relaxed without losing the selection',()=>{
  const {click,el,total,all}=planner(render({...defaults,annaDays:'1',veraDays:'2'},{demo:true}));
  click('[data-service=care]','[data-tab=brows]','[data-pick=lift]','#next','[data-master=anna]','[data-master=vera]','#next');
  assert.equal(all('#days .unavailable').length,7);
  assert.ok(el('#next').disabled);
  assert.equal(el('#flexible').hidden,false);
  click('#flexible');
  assert.ok(all('#slots button').length>0);
  assert.equal(total(),5600);
});

test('switching from a day off to any stylist keeps the chosen date if it fits',()=>{
  const {click,el}=planner();
  click('[data-service=cut]','#next','[data-master=anna]','#next','#days button:nth-child(2)');
  assert.ok(el('#next').disabled);
  click('#flexible');
  assert.equal(el('#days [aria-pressed=true] b').textContent,'24');
  assert.ok(el('#slots button'));
  assert.ok(el('#next').disabled);
});

test('customer hours, price, contact link and midnight rollover in the salon time zone',()=>{
  const {click,el,advance,start}=planner(render({...customer,cutPrice:3100,cutMin:90,offset:7},{slug}));
  click('[data-service=cut]','#next','[data-master=anna]','#next');
  start('09:00');
  const url=new URL(el('#email').getAttribute('href'));
  assert.equal(url.pathname,customer.email);
  assert.match(url.searchParams.get('body'),/09:00–10:30 · Анна · Стрижка и укладка · 3\s100 ₽/);
  assert.match(url.searchParams.get('body'),/требует подтверждения/);
  advance(11);
  click('#next');
  assert.match(el('#empty').textContent,/Дата изменилась/);
  assert.ok(el('#next').disabled);
  assert.equal(el('#step3').hidden,true);
});

test('editor rejects overlapping shifts, impossible services and invalid publication details',()=>{
  assert.deepEqual(intervals('09:00-11:00,11:00–12:00, 13:15-16:45'),[[540,720],[795,1005]]);
  for(const annaTimes of ['09:00-13:00,12:45-15:00','13:00-09:00','09:07-12:00','00:00-24:00',''])assert.throws(()=>normalizeContent({annaTimes}));
  for(const input of [{cutMin:46},{carePrice:-50},{ritaDays:'71x'},{mariaDays:'55'},{offset:19},{coverImage:'data:text/plain,image'}])assert.throws(()=>normalizeContent(input));
  assert.throws(()=>validatePublication(defaults));
  assert.throws(()=>validatePublication({...customer,cutMin:300}),/нет времени/);
  assert.doesNotThrow(()=>validatePublication(customer));
  assert.throws(()=>render(customer,{slug:'krug-11111111-1111-4111-8111-111111111111'}));
  const html=render({...defaults,cutName:'</script><script>unexpected</script>'},{preview:true});
  assert.doesNotMatch(html,/<script>unexpected|mailto:|tel:/);
  assert.equal(JSON.parse(parseHTML(html).document.querySelector('#settings').textContent).menu[0].services[0].name,'</script><script>unexpected</script>');
});
