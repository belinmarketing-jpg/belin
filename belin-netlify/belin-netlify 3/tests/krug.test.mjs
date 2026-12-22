import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateTerms} from '../public/assets/storefront.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';
import {defaults,render,normalizeContent,validatePublication,editorFields} from '../public/assets/krug.mjs';

const read=file=>readFile(new URL('../public/templates/krug/'+file,import.meta.url),'utf8');
const script=await read('site.js');
const demo=await read('demo/index.html');
const slug='krug-11111111-1111-4111-8111-111111111111';
const customer={...defaults,company:'Тест',address:'Мастерская',email:'qa@example.invalid',phone:'+7 (000) 000-00-00',operatorName:'Тест',privacyText:'Текст для проверки. '.repeat(9)};

function browser(html=demo){
  const {document,window}=parseHTML(html);
  const el=sel=>document.querySelector(sel);
  for(const input of document.querySelectorAll('input'))input.checked=input.hasAttribute('checked');
  el('#decoder').close=()=>{};
  el('#calc').scrollIntoView=()=>{};
  let output;
  const context=vm.createContext({document,window,innerHeight:900,Blob,
    setTimeout:fn=>fn(),URL:{createObjectURL:blob=>{output=blob;return 'blob:test'},revokeObjectURL(){}},
    fetch(){throw Error('No requests allowed from this calculator')}});
  vm.runInContext(script,context);
  function change(selector,value){
    const elem=el(selector);
    if(elem.type==='radio')for(const opt of document.querySelectorAll('[name="'+elem.name+'"]'))opt.checked=false;
    elem.checked=value;
    elem.dispatchEvent(new window.Event('change',{bubbles:true}));
  }
  const radio=value=>change(`[value="${value}"][type=radio]`,true);
  const mark=code=>{el('#code').value=code;el('#apply-size').click()};
  const step=(name,n)=>{for(let i=0;i<Math.abs(n);i++)el(`[data-step="${name}"][value="${Math.sign(n)}"]`).click()};
  return {el,change,radio,step,mark,total:()=>Number(el('#total').textContent.replace(/\D/g,'')),download:()=>output.text()};
}
test('Krug is a distinct single-page template with reproducible demo and no booking',async()=>{
  assert.equal(demo,render(defaults,{demo:true}));
  assert.doesNotMatch(demo,/mailto:|tel:|<form|\/api\/platform/);
  const {document}=parseHTML(demo);
  assert.match(document.querySelector('[name=robots]').content,/noindex/);
  assert.equal(document.querySelectorAll('[name=diameter]').length,10);
  assert.ok(document.querySelector('a[href="/templates/krug/"]'));
  const tpl=mergeTemplates().find(x=>x.title==='Круг');
  assert.deepEqual(tpl.annual,templateTerms().annual);
  assert.equal(tpl.demo_url,'/templates/krug/demo/');
  assert.equal(tpl.category,'Шиномонтаж');
  assert.equal(siteTemplate('belin-krug'),templateForAddress(slug));
  assert.equal((await siteTemplate('belin-krug').load()).render,render);
});
test('marking parser applies one supported diameter and keeps the previous price on invalid input',()=>{
  const {mark,total,el}=browser();
  assert.equal(total(),3000);
  for(const [value,r,cost] of [['R13',13,2400],['195/65 R15',15,2400],['205/55Р16',16,3000],['225/55 R18 98V',18,3700],['235/35 ZR19 91Y XL',19,3700],['22',22,4600]]){
    mark(value);
    assert.equal(total(),cost);
    assert.equal(el('.marking mark').textContent,String(r));
    assert.ok(el(`[name=diameter][value="${r}"]`).checked);
  }
  for(const value of ['','R12','23','205/55','19.5','R17 R16','205/55 R30 91V','R19 garbage']){
    mark(value);
    assert.equal(el('#code').getAttribute('aria-invalid'),'true');
    assert.equal(total(),4600);
  }
});
test('wheel swap has independent balance selection and never charges a tyre fitting surcharge',()=>{
  const {el,radio,total,change}=browser();
  radio('runflat');
  assert.equal(total(),4000);
  radio('swap');
  assert.equal(total(),800);
  assert.ok(el('#rubber').hidden);
  assert.equal(el('#balance').disabled,false);
  change('#balance',true);
  assert.equal(total(),1600);
  radio('fit');
  assert.equal(total(),4000);
  assert.ok(el('#balance').disabled);
  radio('swap');
  assert.equal(total(),1600);
  el('#reset').click();
  assert.equal(total(),3000);
});
test('per-wheel storage, bounded counters and exported price breakdown agree',async()=>{
  const {el,step,change,total,download}=browser();
  change('#keep',true);
  assert.equal(total(),5880);
  el('#save').click();
  const file=await download();
  assert.match(file,/Хранение · 120 ₽ × 4 × 6 мес. = 2\s880 ₽/);
  assert.match(file,/Итого — 5\s880 ₽/);
  assert.match(file,/Запись не создана/);
  step('months',10);step('qty',1);
  assert.equal(total(),8760);
  step('months',-13);step('qty',-6);
  assert.equal(total(),870);
  assert.ok(el('[data-step=months][value="-1"]').disabled);
  assert.ok(el('[data-step=qty][value="-1"]').disabled);
  change('#keep',false);
  assert.equal(total(),750);
  el('#add-storage').click();
  assert.equal(total(),870);
});
test('price list preserves an exact size within the selected band, switching bands when needed',()=>{
  const {el,radio,total}=browser();
  radio(19);
  el('[data-tab=swap]').click();
  el('[data-band="18"]').click();
  assert.match(el('#spec').textContent,/R19/);
  assert.equal(total(),1000);
  el('[data-band="20"]').click();
  assert.match(el('#spec').textContent,/R20/);
  assert.equal(total(),1200);
});
test('workshop editing validates rates, images and contact details, and only published copies can email',()=>{
  assert.throws(()=>validatePublication(defaults));
  for(const row of [{diameter:12},{diameter:23},{months:0},{months:13},{months:3.5},{mediumfit:0},{runflat:-1},{smalllift:'100'},{wheelImage:'javascript:void(0)'},{storageImage:'https://u:pass@example.org/f'},{primary:'red"'}])assert.throws(()=>normalizeContent(row));
  assert.match(editorFields('services',(_,k)=>k),/mediumfit/);
  const custom=validatePublication({...customer,company:'</script><b>Круг</b>',diameter:17,mediumfit:425});
  assert.doesNotMatch(render(custom,{preview:true}),/mailto:|tel:/);
  const {el,total}=browser(render(custom,{slug}));
  assert.equal(el('.brand b'),null);
  assert.ok(el('[href="tel:+70000000000"]'));
  assert.equal(total(),3300);
  const mail=new URL(el('#send').getAttribute('href'));
  assert.equal(mail.pathname,customer.email);
  assert.match(mail.searchParams.get('body'),/3\s300 ₽/);
});
