import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';
import {mergeTemplates,templateTerms} from '../public/assets/storefront.mjs';
import {siteTemplate,templateForAddress} from '../public/assets/template-registry.mjs';
import {defaults,render,normalizeContent,validatePublication,editorFields,priceBook} from '../public/assets/hod.mjs';

const read=name=>readFile(new URL('../public/templates/hod/'+name,import.meta.url),'utf8');
const script=await read('site.js');
const slug='hod-11111111-1111-4111-8111-111111111111';
const customer={...defaults,company:'Тест',address:'Тестовая мастерская',email:'qa@example.invalid',phone:'+7 (000) 000-00-00',operatorName:'Тест',privacyText:'Текст для проверки. '.repeat(9)};
function browser(page){
  const {document,window}=parseHTML(page);
  const el=sel=>document.querySelector(sel);
  for(const select of document.querySelectorAll('select')){
    // linkedom doesn't provide value selection for native selects.
    Object.defineProperties(select,{
      value:{value:'',writable:true},
      selectedIndex:{get(){return Array.from(this.options).findIndex(o=>o.value===this.value)}}
    });
  }
  for(const check of document.querySelectorAll('input'))check.checked=check.hasAttribute('checked');
  const context=vm.createContext({document,window,innerHeight:900,console,
    fetch(){throw Error('No requests should be made by this planner')}});
  vm.runInContext(script,context);
  function change(selector,value){
    const elem=el(selector);
    if(typeof value==='boolean')elem.checked=value;
    else elem.value=value;
    elem.dispatchEvent(new window.Event('change',{bubbles:true}));
  }
  return {el,change,total:()=>Number(el('#total').textContent.replace(/\D/g,''))};
}
test('Hod demo is reproducible and separated from provisioned sites',async()=>{
  const html=await read('demo/index.html');
  assert.equal(html,render(defaults,{demo:true}));
  assert.doesNotMatch(html,/mailto:|tel:|<form|\/api\/platform/);
  const {document}=parseHTML(html);
  assert.match(document.querySelector('[name=robots]').content,/noindex/);
  assert.equal(document.querySelectorAll('[data-tile]').length,4);
  assert.equal(document.querySelectorAll('dialog').length,4);
  assert.ok(document.querySelector('a[href="/templates/hod/"]'));
  const tpl=mergeTemplates().find(x=>x.title==='Ход');
  assert.deepEqual(tpl.annual,templateTerms().annual);
  assert.equal(tpl.demo_url,'/templates/hod/demo/');
  assert.equal(siteTemplate('belin-hod'),templateForAddress(slug));
  assert.equal((await siteTemplate('belin-hod').load()).render,render);
  assert.throws(()=>render(customer,{slug:'proem-'+slug.slice(4)}));
});
test('job bundles deduplicate labour, parts and time and undo cleanly',()=>{
  const {el,change,total}=browser(render(defaults,{demo:true}));
  assert.equal(el('#save').disabled,true);
  change('[value=oil]',true);
  assert.equal(total(),5400);
  change('[value=regular]',true);
  assert.equal(total(),9100);
  assert.equal(el('[value=oil]').disabled,true);
  assert.equal(el('#rows').children.length,3);
  assert.equal(el('#duration').textContent,'1 ч 30 мин');
  change('#own',true);
  assert.equal(total(),3300);
  change('[value=regular]',false);
  assert.equal(el('[value=oil]').disabled,false);
  assert.equal(total(),1200);
  change('#own',false);
  el('[data-shift="1"]').click();
  assert.equal(total(),6480);
  el('[data-shift="1"]').click();
  assert.equal(total(),7560);
  el('#clear').click();
  assert.equal(el('#copy').disabled,true);
  assert.equal(el('#day').disabled,true);
  assert.equal(el('#total').textContent,'—');
});
test('visit duration limits start times, clears invalid choices and handles a short shift',()=>{
  const {change,el,total}=browser(render(defaults,{demo:true}));
  change('[value=regular]',true);
  assert.equal(el('#day').options.length,8);
  const date=el('#day').options[1].value;
  change('#day',date);
  assert.equal(el('#time').lastElementChild.textContent,'18:30');
  change('#time','1110');
  assert.match(el('#range').textContent,/18:30–20:00/);
  change('[value=pads]',true);
  assert.equal(total(),16100);
  assert.equal(el('#duration').textContent,'2 ч 30 мин');
  assert.equal(el('#time').value,'');
  assert.equal(el('#range').textContent,'');
  assert.match(el('#hint').textContent,/после закрытия/);
  assert.equal(el('#time').lastElementChild.textContent,'17:30');
  const short=browser(render({...defaults,start:10,close:12},{preview:true}));
  short.change('[value=regular]',true);
  short.change('[value=pads]',true);
  assert.ok(short.el('#day').disabled);
  assert.match(short.el('#hint').textContent,/больше дня/);
  assert.equal(short.total(),16100);
});
test('Hod validates editor changes and only the hosted copy can contact the workshop',()=>{
  assert.throws(()=>validatePublication(defaults));
  assert.throws(()=>validatePublication({...customer,start:19,close:20}));
  for(const row of [{start:-1},{close:25},{offset:4.5},{oilWork:0},{scanMin:0},{padsParts:-1},{crossRate:-1},{shopImage:'javascript:void(0)'},{suvImage:'https://foo:pass@example.org/file'},{primary:'red"'}])assert.throws(()=>normalizeContent(row));
  assert.match(editorFields('services',(_,k)=>k),/filtersParts/);
  const content=validatePublication({...customer,oilWork:1500,oilMin:60,sportRate:110,company:'</script><b>Тест</b>'});
  assert.equal(priceBook(content)[0].jobs.oil.labour,1650);
  assert.doesNotMatch(render(content,{preview:true}),/mailto:|tel:/);
  const html=render(content,{slug}),{el,change,total}=browser(html);
  assert.equal(el('.brand b'),null);
  assert.ok(el('[href="tel:+70000000000"]'));
  assert.ok(el('#send').hidden);
  change('[value=regular]',true);
  assert.equal(total(),10340);
  assert.equal(el('#duration').textContent,'1 ч 50 мин');
  assert.ok(!el('#send').hidden);
  const mail=new URL(el('#send').getAttribute('href'));
  assert.equal(mail.pathname,customer.email);
  assert.match(mail.searchParams.get('body'),/10\s340 ₽/);
  el('#clear').click();assert.ok(el('#send').hidden);
});
