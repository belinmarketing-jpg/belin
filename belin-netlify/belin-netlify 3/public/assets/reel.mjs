import {escapeHTML as esc,safeURL} from './storefront.mjs';
import {workArt} from './work-art.mjs';
const container=document.getElementById('player');
window.BELIN_PUBLIC_DATA.then(({projects})=>{
 const eligible=projects.filter(x=>x.published && safeURL(x.image) && (!x.mobile||safeURL(x.mobile)) && /^\/cases\/[a-z0-9-]+$/.test(x.url) && x.url==='/cases/'+x.slug);
 const rows=[...eligible.filter(x=>x.featured),...eligible.filter(x=>!x.featured)].slice(0,4);
 if(!rows.length){container.hidden=true;return}
 container.innerHTML=rows.map((x,i)=>`<a href="${esc(x.url)}" class="work-link">
  ${workArt(x,i<2)}
  <div class="work-caption"><div><h3>${esc(x.title)}</h3><p>${esc(x.headline)}</p></div><span>${esc(x.category.split(' · ')[0])} ↗</span></div></a>`).join('');
}).catch(()=>{ /* The link to the server-rendered portfolio is always available. */ });
import('./mark.mjs').then(({lightMark})=>lightMark(document.querySelector('.form-3d canvas'))).catch(()=>{ /* Static artwork stays visible if WebGL is unavailable. */ });
