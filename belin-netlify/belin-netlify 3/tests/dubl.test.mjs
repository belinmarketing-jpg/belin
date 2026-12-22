import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateTerms} from '../public/assets/storefront.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';
import {defaults,render,intervals,normalizeContent,validatePublication,editorFields} from '../public/assets/dubl.mjs';

const read=file=>readFile(new URL('../public/templates/dubl/'+file,import.meta.url),'utf8');
const script=await read('site.js'),demo=await read('demo/index.html');
const slug='dubl-11111111-1111-4111-8111-111111111111';
const customer={...defaults,company:'Тест',address:'Студия',email:'qa@example.invalid',phone:'+7 (000) 000-00-00',operatorName:'Тест',privacyText:'Текст для проверки. '.repeat(9)};
function planner(html=demo){
  const {document,window}=parseHTML(html);
  const el=sel=>document.querySelector(sel),all=sel=>[...document.querySelectorAll(sel)];
  for(const s of all('select')){
    const value=(s.querySelector('[selected]')||s.querySelector('option')).getAttribute('value');
    Object.defineProperty(s,'value',{value,writable:true});
  }
  let output,now=Date.parse('2026-12-20T08:00:00Z');
  class Clock extends Date{
    static now(){return now}
  }
  vm.runInNewContext(script,{document,window,Blob,TextEncoder,crypto,Date:Clock,setTimeout:fn=>fn(),
    URL:{createObjectURL:blob=>{output=blob;return 'blob:test'},revokeObjectURL(){}},
    fetch(){throw Error('The planner must work offline')}});
  const click=(...selectors)=>selectors.forEach(sel=>{
    const button=el(sel);assert.ok(button&&!button.disabled,sel);button.click();
  });
  const choose=(selector,value)=>{
    const target=el(selector);target[typeof value==='boolean'?'checked':'value']=value;
    target.dispatchEvent(new window.Event('change'));
  };
  return {el,all,click,choose,advance:hours=>{now+=hours*3600000},download:()=>output?.text(),
    total:()=>Number(el('#total').textContent.replace(/\D/g,''))};
}

test('Dubl appears once, with its own single-page price, address and offline demo',async()=>{
  const {document}=parseHTML(demo);
  assert.equal(demo,render(defaults,{demo:true}));
  assert.match(document.querySelector('meta[name=robots]').content,/noindex/);
  assert.doesNotMatch(demo,/mailto:|tel:|<form|mimoza|clean/i);
  assert.equal(document.querySelectorAll('[data-guest]').length,2);
  assert.equal(document.querySelectorAll('[data-person]').length,4);
  for(const e of document.querySelectorAll('a[href^="#"]'))assert.ok(document.getElementById(e.getAttribute('href').slice(1)));
  for(const e of document.querySelectorAll('img,source'))assert.ok((await read((e.getAttribute('src')||e.getAttribute('srcset')).split('/dubl/')[1])).length);
  const tpl=mergeTemplates([{title:'BELIN Дубль',price:'12 000 ₽'}]).filter(t=>t.title==='Дубль');
  assert.equal(tpl.length,1);assert.equal(tpl[0].price,templateTerms().price);
  assert.equal(tpl[0].demo_url,'/templates/dubl/demo/');
  assert.equal(tpl[0].details_url,'/templates/dubl/');
  assert.equal(siteTemplate('belin-dubl'),templateForAddress(slug));
  assert.equal((await siteTemplate('belin-dubl').load()).render,render);
  for(const field of ['offset','iraTimes','maxDays','levName','timImage','cropMin','beardPrice']){
    assert.ok(editorFields('services',(_,name)=>' '+name).includes(' '+field));
  }
});

test('Two different barbers start together, and the longer visit sets the calendar end',async()=>{
  const {el,all,total,click,download}=planner();
  assert.equal(all('#days button').length,7);
  assert.equal(total(),2600);
  assert.equal(el('#range').textContent,'10:00 – 10:45');
  assert.match(el('#details').textContent,/Макс.*10:00 – 10:45.*Тимур.*10:00 – 10:30/);
  assert.match(el('#joint').textContent,/45 мин.*Гость 2.*15 мин/);
  click('#switchPair');
  assert.match(el('#details').textContent,/Тимур.*Макс/);
  click('#download');assert.match(await download(),/21 декабря.*10:00 – 10:45/);
  click('#calendar');
  const event=await download();
  assert.match(event,/DTSTART:20261221T050000Z\r\nDTEND:20261221T054500Z/);
  assert.match(event,/STATUS:TENTATIVE/);
  assert.doesNotMatch(event,/ATTENDEE|VALARM|ORGANIZER/);
  for(const line of event.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
});

test('A break cannot split a cut, barbers cannot be shared, and an unavailable date is disabled',()=>{
  const {el,all,click,choose}=planner();
  choose('#person0','max');choose('#person1','tim');
  assert.equal(el('#person1 option[value=max]').disabled,true);
  assert.equal(el('#days button:nth-child(2)').disabled,true);
  click('[data-period="1"]');
  const times=()=>all('#times button').map(e=>e.textContent);
  assert.ok(times().includes('12:30'));
  assert.ok(!times().includes('12:45')&&!times().includes('14:00')&&times().includes('15:00'));
  choose('#extra1',true);
  assert.ok(!times().includes('12:30')&&times().includes('12:00'));
  assert.equal(el('#switchPair').hidden,true);
  click('[data-person=tim]');
  assert.equal(el('#person0').value,'tim');
  assert.equal(el('#person1').value,'');
});

test('Single, duo, extras, haircut links and reset recompute the full receipt',()=>{
  const {el,total,click,choose}=planner();
  click('[data-count="1"]');assert.equal(total(),1600);
  assert.equal(el('[data-guest="1"]').hidden,true);
  click('[data-service=long]');choose('#extra0',true);
  assert.equal(total(),2800);assert.match(el('#joint').textContent,/90 мин/);
  click('#double');assert.equal(total(),3800);
  choose('#service0','beard');assert.equal(total(),1900);assert.equal(el('#extra0').checked,false);
  assert.ok(el('#extra0').closest('label').hidden);
  el('#visit').scrollIntoView=()=>{};
  click('#reset');assert.equal(total(),2600);
});

test('No overlapping shifts yields no plan until preferences are relaxed',()=>{
  const {el,choose,click,total}=planner(render({...defaults,maxDays:'1',iraDays:'2'},{preview:true}));
  choose('#person0','max');choose('#person1','ira');
  assert.equal(el('#calendar').disabled,true);
  assert.equal(el('#download').disabled,true);
  assert.ok(!el('#empty').hidden&&!el('#flexible').hidden);
  assert.equal(total(),2600);click('#flexible');
  assert.equal(el('#download').disabled,false);
  assert.ok(el('#empty').hidden);
});

test('A date change forces review before export and the public site addresses its owner',async()=>{
  const {el,click,download,advance}=planner(render(customer,{slug}));
  assert.match(el('#email').getAttribute('href'),/^mailto:qa@example\.invalid\?subject=/);
  assert.ok(el(`a[href="/s/${slug}/privacy"]`));
  advance(24);click('#download');
  assert.equal(await download(),undefined);
  assert.match(el('#feedback').textContent,/новый день/);
  click('#download');assert.match(await download(),/22 декабря/);
});

test('Dubl validates schedules, editable photos, required details and publication settings',()=>{
  assert.equal(validatePublication(customer).company,'Тест');
  assert.throws(()=>validatePublication(defaults));
  assert.throws(()=>validatePublication({...customer,maxDays:'1',iraDays:'2',timDays:'3',levDays:'4'}));
  assert.deepEqual(intervals('09:00-10:30, 10:30–13:00'),[[540,780]]);
  for(const field of [{maxTimes:'10:00-14:00,13:00-15:00'},{maxDays:'116'},{timImage:'javascript:alert(1)'},{primary:'red'},{beardPrice:0},{shortMin:32},{cropMin:NaN},{offset:20}])assert.throws(()=>normalizeContent(field));
  const html=render({...defaults,maxName:'</script><img src=x>',cropName:'<b>фото</b>'},{preview:true});
  const {document}=parseHTML(html);
  assert.equal(document.querySelectorAll('script').length,2);
  assert.equal(document.querySelector('img[src=x]'),null);
  assert.equal(JSON.parse(document.querySelector('#settings').textContent).people[0].name,'</script><img src=x>');
});
