import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {defaults,render,normalizeContent,validatePublication,editorFields} from '../public/assets/takt.mjs';
test('Takt demo is reproducible and isolated from real orders',async()=>{
 const page=render(defaults,{demo:true}),{document}=parseHTML(page);
 assert.equal(page,await readFile(new URL('../public/templates/takt/demo/index.html',import.meta.url),'utf8'));
 assert.equal(document.querySelector('form,[href^="mailto:"],[href^="tel:"]'),null);
 assert.ok(document.querySelector('meta[name=robots]').content.includes('noindex'));
 assert.throws(()=>validatePublication(defaults));
 for(const values of [{glass:0},{fit:-10},{sash:0.1},{cover:'javascript:void(0)'}])assert.throws(()=>normalizeContent(values));
 for(const k of ['glass','fit','sash'])assert.ok(editorFields('services',(_,name)=>name).includes(k));
 assert.match(render({glass:7000},{preview:true}),/data-glass="7000"/);
});
