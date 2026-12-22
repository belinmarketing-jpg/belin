import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateTerms} from '../public/assets/storefront.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';
import {defaults,render,normalizeContent,validatePublication,editorFields} from '../public/assets/bort.mjs';

const read=file=>readFile(new URL('../public/templates/bort/'+file,import.meta.url),'utf8');
const script=await read('site.js'),demo=await read('demo/index.html');
const slug='bort-11111111-1111-4111-8111-111111111111';
const customer={...defaults,company:'Тест',address:'Диспетчерская',email:'qa@example.invalid',phone:'+7 (000) 000-00-00',operatorName:'Тест',privacyText:'Текст для проверки. '.repeat(9)};
function calculator(html=demo){
  const {document,window}=parseHTML(html);
  const el=sel=>document.querySelector(sel);
  let file=null;
  vm.runInNewContext(script,{document,window,Blob,setTimeout:fn=>fn(),
    URL:{createObjectURL:blob=>{file=blob;return 'blob:test'},revokeObjectURL(){}},
    fetch(){throw Error('Demo must work offline')}});
  function set(key,value){
    const target=el('#'+key);target.value=String(value);
    target.dispatchEvent(new window.Event('input'));
  }
  function click(selector){
    const b=el(selector);assert.ok(b&&!b.disabled,selector);b.click();
  }
  return {el,set,click,amount:()=>Number(el('#sum').textContent.replace(/\D/g,'')),download:()=>file?.text()};
}

test('Bort has an explicit route, one standard single-page entry, and an isolated demo',async()=>{
  assert.equal(demo,render(defaults,{demo:true}));
  const {document}=parseHTML(demo);
  assert.match(document.querySelector('meta[name=robots]').content,/noindex/);
  assert.doesNotMatch(demo,/mailto:|tel:|<form|dubl|mimoza|clean/i);
  assert.equal(document.querySelectorAll('[data-car]').length,3);
  assert.equal(document.querySelectorAll('[data-load]').length,4);
  for(const a of document.querySelectorAll('a[href^="#"]'))assert.ok(document.getElementById(a.getAttribute('href').slice(1)));
  const list=mergeTemplates([{title:'BELIN Борт',price:'12 000 ₽'}]).filter(t=>t.title==='Борт');
  assert.equal(list.length,1);assert.equal(list[0].price,templateTerms().price);
  assert.equal(list[0].demo_url,'/templates/bort/demo/');assert.equal(list[0].details_url,'/templates/bort/');
  assert.equal(siteTemplate('belin-bort'),templateForAddress(slug));
  assert.equal((await siteTemplate('belin-bort').load()).render,render);
});

test('Two moving hours, crew and total extra mileage are counted once and exported',async()=>{
  const {el,set,click,amount,download}=calculator();
  assert.equal(amount(),5100);assert.equal(el('#choice').textContent,'Фургон');
  assert.equal(el('[data-model=s]').disabled,true);
  set('km',20);assert.equal(amount(),5800);
  click('#save');const txt=await download();assert.match(txt,/20 км.*35 ₽.*700 ₽/);
  assert.match(txt,/Итого · 5\s800 ₽/);assert.match(txt,/Заказ не оформлен/);
  click('[data-target=crew][data-delta="-1"]');assert.equal(amount(),4600);
  click('[data-target=hours][data-delta="1"]');assert.equal(amount(),6550);
  click('#reset');assert.equal(amount(),5100);
});

test('Vehicle minimum never increases the crew bill, and a tall appliance stays upright',()=>{
  const {el,click,set,amount}=calculator();
  click('[data-load=fridge]');assert.equal(amount(),7800);
  assert.equal(el('#choice').textContent,'Удлинённый фургон');
  assert.match(el('#reason').textContent,/17 см высоты/);
  set('hours',1);assert.equal(amount(),6600);
  set('crew',0);assert.equal(amount(),5400);assert.match(el('#bill').textContent,/Без грузчиков/);
  assert.equal(el('[data-target=crew][data-delta="-1"]').disabled,true);
});

test('Floor orientation, mixed rows, total weight, price comparison and oversized loads',()=>{
  const {el,set,click,amount}=calculator();
  click('[data-load=box]');assert.equal(amount(),4200);
  assert.equal(el('#map').querySelectorAll('rect[fill="var(--accent)"]').length,8);
  click('[data-model=m]');assert.equal(amount(),5100);
  click('[data-model=s]');assert.equal(amount(),4200);
  set('length',40);set('width',60);set('pieces',9);
  assert.equal(el('#choice').textContent,'Каблук');
  set('pieces',10);assert.equal(el('#choice').textContent,'Фургон');
  set('pieces',2);set('weight',275);assert.equal(amount(),4200);
  set('weight',276);assert.equal(amount(),5100);
  set('weight',901);assert.equal(el('#quote').hidden,true);
  assert.equal(el('#save').disabled,true);assert.match(el('#status').textContent,/перевес 2 кг/);
  set('weight',10);set('width',160);set('length',120);
  assert.equal(el('#choice').textContent,'Фургон');
  set('pieces',1);assert.equal(el('#choice').textContent,'Каблук');
  set('height',230);assert.equal(el('#sum').textContent,'');assert.equal(el('#map').hidden,true);
  click('[data-load=desk]');click('[data-car=l]');assert.equal(amount(),7800);
  click('[data-load=fridge]');click('[data-car=m]');assert.match(el('#status').textContent,/17 см/);
});

test('Mixed orientations in the same layer fit more boxes than a uniform grid',()=>{
  const {el,set,click}=calculator(render({...defaults,slength:200,swidth:100},{preview:true}));
  click('[data-load=box]');set('pieces',8);
  assert.equal(el('#choice').textContent,'Каблук');
  set('pieces',9);assert.equal(el('#choice').textContent,'Фургон');
});

test('Edited tariffs and contact details apply, and invalid input removes stale quotes',()=>{
  const {el,set,amount}=calculator(render({...customer,mrate:1250,mover:650},{slug}));
  assert.equal(amount(),5100);
  assert.match(el('#email').getAttribute('href'),/^mailto:qa@example\.invalid\?subject=/);
  assert.ok(el(`a[href="/s/${slug}/privacy"]`));
  for(const [key,val]of [['hours',''],['crew',-1],['length',0],['pieces',51],['km',1.5]]){
    const before=el('#'+key).value;set(key,val);assert.ok(el('#quote').hidden);
    assert.ok(!el('#email').hasAttribute('href'));assert.ok(!el('#status').hidden);
    set(key,before);assert.ok(!el('#quote').hidden);assert.equal(amount(),5100);
  }
  set('crew',0);assert.equal(amount(),2500);
});

test('Editable fleet, publication details, markup escaping and numeric bounds',()=>{
  assert.equal(validatePublication(customer).company,'Тест');
  assert.throws(()=>validatePublication(defaults));assert.throws(()=>validatePublication({...customer,mName:customer.lName}));
  const available=editorFields('services',(_,name)=>' '+name);
  for(const k of ['mover','slength','mrate','lminimum','lkm','sName','mcapacity'])assert.ok(available.includes(' '+k));
  for(const wrong of [{cover:'javascript:alert(1)'},{swidth:0},{accent:'red'},{mkm:-1},{mminimum:15},{mover:Infinity},{lcapacity:1.5}])assert.throws(()=>normalizeContent(wrong));
  const {document}=parseHTML(render({...defaults,sName:'</script><img src=x>',company:'<h1>X</h1>'},{preview:true}));
  assert.equal(document.querySelectorAll('script').length,2);
  assert.equal(document.querySelectorAll('h1').length,1);assert.equal(document.querySelector('img[src=x]'),null);
});
