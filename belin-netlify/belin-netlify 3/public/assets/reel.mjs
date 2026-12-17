import {escapeHTML as esc,safeURL} from './storefront.mjs';

const poster=document.querySelector('.poster');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const model=poster.querySelector('.sculpt');
// Depth slices of the studio's own product render, projected in 3D.
if (!reduced.matches) {
  const img=model.firstElementChild;
  for (let z=8;z>=-12;z-=4) {
    const layer=img.cloneNode();
    layer.removeAttribute('fetchpriority');
    layer.style.transform=`translateZ(${z}px)`;
    model.append(layer);
  }
  let x=0,y=0,tx=0,ty=0,frame;
  function tick(){
    x+=(tx-x)*.12; y+=(ty-y)*.12;
    model.style.setProperty('--x',(-y*24)+'deg');
    model.style.setProperty('--y',(x*31)+'deg');
    model.style.setProperty('--z',(-14+x*16)+'deg');
    frame=Math.abs(x-tx)+Math.abs(y-ty)>.002?requestAnimationFrame(tick):0;
  }
  function move(a,b){tx=a;ty=b;if(!frame)frame=requestAnimationFrame(tick)}
  poster.addEventListener('pointermove',ev=>{
    if (reduced.matches)return;
    const r=poster.getBoundingClientRect();
    move((ev.clientX-r.left)/r.width-.5,(ev.clientY-r.top)/r.height-.5);
  });
  for (const type of ['pointerleave','pointercancel','pointerup']) poster.addEventListener(type,()=>move(0,0));
  reduced.addEventListener('change',()=>move(0,0));
}
const player=document.getElementById('player');
const controls=document.querySelector('.reel-controls');
const arrow=document.querySelector('.reel-head svg').outerHTML;
const palette={kadro:'#9dbaff',show:'#ff4943',rose:'#fac7d8',tss:'#acd8cc',white:'#f2dec1',zarya:'#79274a',scan:'#a5bb8b',clean:'#b1efdb'};
window.BELIN_PUBLIC_DATA.then(({projects})=>{
 const eligible=projects.filter(x=>x.published && safeURL(x.image) && /^\/cases\/[a-z0-9-]+$/.test(x.url));
 const order=[...eligible.filter(x=>x.featured).map(x=>x.slug),'chvch','rosa','scanplan','zarya','belin-merch','sloy'];
 const rows=[...new Set([...order.map(key=>eligible.find(x=>x.slug===key)),...eligible].filter(Boolean))].slice(0,8);
 if(!rows.length){document.querySelector('#pricing a').hidden=true;return;}
 let index=0,drag,swiped=false;
 const show=(delta=0)=>{
   index=(index+delta+rows.length)%rows.length;
   const c=rows[index],mob=safeURL(c.mobile);
   player.innerHTML=`<a draggable="false" href="${esc(c.url)}" class="reel-item ${delta?'change':''}"><div class="reel-image ${mob?'':'art'}"><img class="screen" src="${esc(c.image)}" alt="${esc(c.alt)}" draggable="false">${mob?`<img draggable="false" class="small-screen" src="${esc(mob)}" alt="">`:''}</div>
   <div class="reel-copy"><small>${esc([c.kind,c.category].filter(Boolean).join(' / '))}</small><h2>${esc(c.title)}</h2><p>${esc(c.headline||c.description)}</p><span class="stroke">Смотреть кейс ${arrow}</span></div></a>`;
   const image=player.querySelector('.reel-image');
   image.style.setProperty('--accent',palette[c.theme]||'#e4e6eb');
   image.style.setProperty('--cover','url('+JSON.stringify(safeURL(c.image))+')');
   controls.querySelector('output').textContent=String(index+1).padStart(2,'0')+' / '+String(rows.length).padStart(2,'0');
 };
 controls.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(i?1:-1));
 player.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];swiped=false});
 player.addEventListener('pointercancel',()=>{drag=null});
 player.addEventListener('pointerup',e=>{
   if(!drag)return;
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null;
   if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6){swiped=true;show(dx<0?1:-1)}
 });
 player.addEventListener('click',e=>{if(swiped&&e.detail)e.preventDefault();swiped=false});
 show();controls.hidden=rows.length<2;
 const kadro=document.querySelector('#pricing a');
 if(!eligible.some(c=>c.slug==='kadro'))kadro.hidden=true;
}).catch(()=>{document.querySelector('#pricing a').href='/cases'});
