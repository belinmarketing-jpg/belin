import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import sharp from 'sharp';
import {workArt} from '../public/assets/work-art.mjs';
import {collection,summaries} from '../lib/portfolio.mjs';
import {html} from '../lib/portfolio-html.mjs';
import {serviceDisplay} from '../public/assets/service-display.mjs';
import {mergeTemplates} from '../public/assets/storefront.mjs';
import catalog from '../data/public-catalog.json' with {type:'json'};

const {visible}=collection([]);
const base=new URL('../public/',import.meta.url);
test('The browser receives dimensions for bundled images including lazy galleries',async()=>{
 const pages=await Promise.all(['index','services','services/ecommerce','templates','templates/clean/index','studio'].map(n=>readFile(new URL(n+'.html',base),'utf8')));
 for(const slug of ['',...visible.map(c=>c.slug)])pages.push(html(visible,slug));
 pages.push(summaries(visible).filter(c=>c.featured).map(c=>workArt(c)).join(''));
 const sizes=new Map();
 for(const markup of pages){
   const {document}=parseHTML(markup);
   for(const node of document.querySelectorAll('img[src]')){
     const src=node.getAttribute('src');
     if(!src.startsWith('/assets/'))continue;
     const w=Number(node.getAttribute('width')),h=Number(node.getAttribute('height'));
     assert(w>0 && h>0,src);
     if(!node.closest('.pf-gallery,.pf-scene,.work-art,.team-screen,.product-pair,.studio-sign'))continue;
     if(!sizes.has(src))sizes.set(src,await sharp(await readFile(new URL(src.slice(1),base))).metadata());
     const meta=sizes.get(src);
     assert(Math.abs(w/h-meta.width/meta.height)<0.002,src);
   }
 }
});
test('Contextual links are useful with scripts disabled and target available offers',async()=>{
 const rates=catalog.services.map(serviceDisplay),templates=mergeTemplates(catalog.templates);
 const {document:shop}=parseHTML(await readFile(new URL('services.html',base),'utf8'));
 let count=0;
 for(const c of visible){
   const {document}=parseHTML(html(visible,c.slug));
   const a=document.querySelector('.pf-story .pf-related a');
   if(!a)continue;
   count++;
   const target=new URL(a.getAttribute('href'),'https://belin.su');
   assert.equal(target.origin,'https://belin.su');
   if(c.slug==='inzheks')assert.equal(target.pathname,'/services/ecommerce');
   else assert(['/services','/templates','/templates/clean/'].includes(target.pathname));
   assert.ok(a.textContent.trim().length>12);
   const term=target.searchParams.get('q');
   const group=target.searchParams.get('compare');
   if(term)assert((target.pathname==='/services'?rates:templates).some(x=>x.title.includes(term)),term);
   if(group)assert(shop.querySelector('[data-compare="'+group+'"]'),group);
   if(target.pathname==='/services')assert(shop.getElementById(target.hash.slice(1)));
   assert(document.querySelector('a[href*="reference="]'));
 }
 assert.equal(count,10);
});
