import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {render,normalizeContent,defaults,validatePublication} from '../public/assets/potok.mjs';
test('Potok demo stays offline and reproducible',()=>{
 const html=render(defaults,{demo:true});
 assert.equal(readFileSync('public/templates/potok/demo/index.html','utf8').trim(),html.trim());
 const {document}=parseHTML(html);
 assert.equal(document.querySelector('form,a[href^="mailto:"],a[href^="tel:"]'),null);
 assert.equal(document.querySelectorAll('#visit article').length,3);
 assert.ok(document.querySelector('meta[name=robots]').content.includes('noindex'));
 assert.throws(()=>validatePublication(defaults));
});
test('Potok validates duration, removal and service rates',()=>{
 for(const bad of [{tap:0},{drainTime:2.5},{washerTime:-1},{removeTime:181},{cover:'javascript:void(0)'}])assert.throws(()=>normalizeContent(bad));
 const html=render({removal:0,tapTime:55,company:'<test>'},{preview:true});
 assert.match(html,/data-cost="0"/);
 assert.match(html,/data-minutes="55"/);
 assert.match(html,/&lt;test&gt;/);
});
