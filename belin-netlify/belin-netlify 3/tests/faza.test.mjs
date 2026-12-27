import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {render,normalizeContent,defaults,validatePublication} from '../public/assets/faza.mjs';

test('Faza demo matches renderer and exposes no real booking',()=>{
 const html=render(defaults,{demo:true});
 assert.equal(readFileSync('public/templates/faza/demo/index.html','utf8').trim(),html.trim());
 const {document}=parseHTML(html);
 assert.equal(document.querySelector('form,a[href^="mailto:"],a[href^="tel:"]'),null);
 assert.equal(document.querySelectorAll('#rooms button').length,6);
 assert.ok(document.querySelector('meta[name=robots]').content.includes('noindex'));
 assert.throws(()=>validatePublication(defaults));
});

test('Faza accepts independent rates and checks editor values',()=>{
 for(const bad of [{socket:0},{switcher:2.5},{light:-1},{minimum:500001},{cover:'javascript:void(0)'}])assert.throws(()=>normalizeContent(bad));
 const html=render({minimum:0,light:715,company:'<test>'},{preview:true});
 assert.match(html,/data-min="0"/);
 assert.match(html,/data-price="715"/);
 assert.match(html,/&lt;test&gt;/);
});
