import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {render,normalizeContent,defaults} from '../public/assets/luch.mjs';

test('Studio preview uses local estimates only and enforces closing time',()=>{
 const html=render(defaults,{demo:true});
 assert.equal(readFileSync('public/templates/luch/demo/index.html','utf8').trim(),html.trim());
 const dom=parseHTML(html);
 const {window:w}=dom;
 w.document.querySelector('option').selected=true;new Function('document',readFileSync('public/templates/luch/site.js','utf8'))(w.document);
 const get=id=>w.document.getElementById(id);
 assert.equal(w.document.querySelector('form,a[href^="mailto:"],a[href^="tel:"]'),null);
 get('people').value='7';
 get('kit').checked=true;get('kit').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.match(get('result').textContent.replace(/\s/g,''),/Итого5000₽/);
 get('start').lastElementChild.selected=true;
 get('start').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.ok(get('save').disabled);
});

test('Studio validates prices, capacity and cover for editor saves',()=>{
 assert.throws(()=>normalizeContent({included:11}));
 assert.throws(()=>normalizeContent({rate:0}));
 assert.throws(()=>normalizeContent({cover:'javascript:void(0)'}));
 assert.equal(normalizeContent({kit:0}).kit,0);
});
