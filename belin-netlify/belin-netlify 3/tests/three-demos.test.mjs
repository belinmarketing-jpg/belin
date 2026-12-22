import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';
import {normalizeContent, renderClean, demoClean} from '../public/assets/clean.mjs';
import {products} from '../public/templates/rosa/demo/products.js';

const root=new URL('../public/',import.meta.url);
const file=path=>new URL(path,root);
const read=path=>readFileSync(file(path),'utf8');
const demo=name=>`templates/${name}/demo/`;
const doc=path=>parseHTML(read(path)).document;
const money=node=>Number(node.textContent.replace(/\D/g,''));

test('All three demos ship complete local assets, internal links and safe preview forms',()=>{
  for(const name of ['clean','sloy','rosa']){
    const base=demo(name);
    const paths=readdirSync(file(base),{recursive:true}).filter(x=>x.endsWith('.html'));
    assert.equal(paths.length,name==='rosa'?27:1);
    for(const html of paths){
      const path=base+html, page=doc(path);
      assert.equal(page.querySelectorAll('h1').length,1,path);
      assert.match(page.querySelector('meta[name=robots]').content,/noindex/);
      const ids=[...page.querySelectorAll('[id]')].map(e=>e.id);
      assert.equal(new Set(ids).size,ids.length,path);
      for(const field of page.querySelectorAll('form')){
        assert.equal(field.getAttribute('method'),'dialog',path);
        assert.equal(field.hasAttribute('action'),false,path);
      }
      for(const el of page.querySelectorAll('[href],[src],[srcset]')){
        const value=el.getAttribute('src')||el.getAttribute('href')||el.getAttribute('srcset');
        const url=new URL(value,'https://belin.su/'+path);
        if(url.origin!=='https://belin.su')continue;
        const dest=url.pathname.slice(1).replace(/\/$/,'/index.html');
        if(!dest.startsWith(base)&&el.tagName==='A')continue;
        assert.ok(existsSync(file(dest)),path+' → '+dest);
        if(url.hash){
          const target=dest===path?page:doc(dest);
          assert.ok(target.getElementById(url.hash.slice(1)),path+' → '+value);
        }
      }
    }
  }
});

test('Fresh Clean is generated from defaults, prior projects retain their saved design',()=>{
  const opts={preview:true,demo:true};
  assert.equal(read(demo('clean')+'index.html'),renderClean(demoClean,opts));
  assert.equal(normalizeContent({}).design,'fresh');
  const previous=normalizeContent({company:'Студия',primary:'#333333'});
  assert.equal(previous.design,undefined);
  assert.equal(previous.headline,'Идеальная чистота.');
  assert.equal(previous.primary,'#333333');
  assert.deepEqual(normalizeContent(previous),previous);
  assert.doesNotMatch(renderClean(previous,opts),/id="tour-kind"/);
});

function fixture(name,source,extra={}){
  const {window,document}=parseHTML(read(demo(name)+'index.html'));
  const $=s=>document.querySelector(s);
  function set(el,key,value){Object.defineProperty(el,key,{value,writable:true,configurable:true})}
  const fire=(s,event='click')=>$(s).dispatchEvent(new window.Event(event,{bubbles:true,cancelable:true}));
  const run=()=>vm.runInNewContext(source,{document,window,URL,console,...extra});
  return {$,fire,run,set};
}

test('Clean carries the chosen service, room fees and extras to the request',()=>{
  const {$,fire,run,set}=fixture('clean',read('assets/clean-runtime.js'));
  set($('#type'),'value','regular');
  set($('#rooms'),'value','1');
  set($('#orderForm'),'elements',{name:$('[name=name]'),details:$('[name=details]')});
  run();
  assert.equal(money($('#price')),2500);
  fire('[data-kind=deep]');
  assert.equal($('#type').value,'deep');
  assert.equal($('#tour-kind').selectedIndex,1);
  fire('[data-room=bath]');
  assert.equal($('[data-list=bath]').hidden,false);
  assert.equal($('[data-list=bath] [data-level="1"]').hidden,false);
  assert.equal($('[data-list=bath] [data-level="2"]').hidden,true);
  $('#rooms').value='3';
  const extra='[data-extra="Мытьё окон"]';
  $(extra).checked=true;
  fire(extra,'input');
  assert.equal(money($('#price')),5750);
  fire('#calcOrder');
  const details=$('[name=details]').value;
  assert.match(details,/Генеральная уборка/);
  assert.match(details,/Мытьё окон/);
  assert.match(details,/5\s750/);
  fire('#reset');
  assert.equal(money($('#price')),2500);
  assert.equal($(extra).checked,false);
});

test('Sloy switches models, redraws shelves and blocks invalid estimates',()=>{
  const {$,fire,run,set}=fixture('sloy',read(demo('sloy')+'site.js'));
  set($('#kind'),'value','0');
  for(const id of ['width','height','depth']){
    Object.defineProperty($('#'+id),'valueAsNumber',{get(){return Number(this.value)}});
  }
  $('#mount').checked=true;
  run();
  fire('[data-slide="1"]');fire('#start');
  assert.equal($('#kind').value,'1');
  assert.equal(money($('#price')),163700);
  const closed=$('#drawing').innerHTML;
  fire('#inside');
  assert.notEqual($('#drawing').innerHTML,closed);
  assert.match($('#drawing').getAttribute('aria-label'),/полки/);
  $('#width').value='700';fire('#width','input');
  assert.equal($('#save').disabled,true);
  assert.equal($('#apply').disabled,true);
  assert.equal($('#price').textContent,'—');
  $('#width').value='300';fire('#width','input');
  $('#mount').checked=false;fire('#mount','change');
  fire('[data-finish="2"]');
  assert.equal(money($('#price')),210400);
  assert.equal($('#save').disabled,false);
});

test('Rosa uses one picture per product and the same prices in all categories',()=>{
  const base=demo('rosa'), list=Object.values(products);
  assert.equal(list.length,11);
  assert.equal(new Set(list.map(p=>p.image)).size,list.length);
  assert.equal(new Set(list.map(p=>p.category)).size,7);
  for(const p of list){
    const page=doc(base+'product/'+p.id+'/index.html');
    assert.equal(page.querySelector('h1').textContent,p.name);
    assert.equal(money(page.querySelector('.price b')),p.price);
    assert.ok(page.querySelector('.product-page img').src.endsWith('/'+p.image+'.webp'));
    for(const path of ['catalog/','catalog/'+p.category+'/',...(p.old?['offers/']:[])]){
      const listing=doc(base+path+'index.html');
      const card=listing.querySelector(`[data-add="${p.id}"]`).closest('article');
      assert.equal(money(card.querySelector('b')),p.price);
      assert.equal(card.querySelector('h3').textContent,p.name);
      assert.ok(card.querySelector('img').src.endsWith('/'+p.image+'.webp'));
    }
  }
});

test('Rosa filters bouquets by mood and uses an odd stem count within budget',()=>{
  const source=read(demo('rosa')+'shop.js').replace(/^import .*?;/,'');
  const {$,fire,run}=fixture('rosa',source,{products});
  run();
  fire('[data-tone=joy]');
  assert.equal($('#match-title').textContent,'Тёплый свет');
  fire('#another');
  assert.equal(money($('#match-price')),4190);
  $('#budget').value='1500';fire('#budget','input');
  assert.equal($('#match-add').dataset.qty,'5');
  assert.equal(money($('#match-price')),1200);
  assert.ok($('#match-open').href.endsWith('tulip/?qty=5'));
  assert.equal($('#another').hidden,true);
});
