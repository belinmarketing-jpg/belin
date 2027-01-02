// Public catalog entries and provisioned customer sites have different lifecycles.
// A product can be viewed and ordered without having a hosted editor.
// Only explicitly registered renderers can handle publications and submissions.
const registered=[
  {key:'belin-takt',prefix:'takt',label:'Такт',editor:'/dashboard/editor/',
    load:()=>import('./takt.mjs')},
  {key:'belin-luch',prefix:'luch',label:'Луч',editor:'/dashboard/editor/',
    load:()=>import('./luch.mjs')},
  {key:'belin-faza',prefix:'faza',label:'Фаза',editor:'/dashboard/editor/',
    load:()=>import('./faza.mjs')},
  {key:'belin-potok',prefix:'potok',label:'Поток',editor:'/dashboard/editor/',
    load:()=>import('./potok.mjs')},
  {key:'belin-zheltok',prefix:'zheltok',label:'Желток',editor:'/dashboard/editor/',
    load:()=>import('./zheltok.mjs')},
  {key:'belin-krut',prefix:'krut',label:'Крут',editor:'/dashboard/editor/',
    load:()=>import('./krut.mjs')},
  {key:'belin-kontur',prefix:'kontur',label:'Контур',editor:'/dashboard/editor/',
    load:()=>import('./kontur.mjs')},
  {key:'belin-smena',prefix:'smena',label:'Смена',editor:'/dashboard/editor/',
    load:()=>import('./smena.mjs')},
  {key:'belin-ritm',prefix:'ritm',label:'Ритм',editor:'/dashboard/editor/',
    load:()=>import('./ritm.mjs')},
  {key:'belin-bort',prefix:'bort',label:'Борт',editor:'/dashboard/editor/',
    load:()=>import('./bort.mjs')},
  {key:'belin-dubl',prefix:'dubl',label:'Дубль',editor:'/dashboard/editor/',
    load:()=>import('./dubl.mjs')},
  {key:'belin-mimoza',prefix:'mimoza',label:'Мимоза',editor:'/dashboard/editor/',
    load:()=>import('./mimoza.mjs')},
  {key:'belin-krug',prefix:'krug',label:'Круг',editor:'/dashboard/editor/',
    load:()=>import('./krug.mjs')},
  {key:'belin-hod',prefix:'hod',label:'Ход',editor:'/dashboard/editor/',
    load:()=>import('./hod.mjs')},
  {key:'belin-proem',prefix:'proem',label:'Проём',editor:'/dashboard/editor/',
    load:()=>import('./proem.mjs')},
  {key:'belin-clean',prefix:'clean',label:'Clean',acceptsLeads:true,editor:'/dashboard/editor/',
    load:async()=>{
      const {renderClean,normalizeContent,validatePublication,defaults}=await import('./clean.mjs');
      return {render:renderClean,normalizeContent,validatePublication,defaults};
    }},
];
export function siteTemplate(key){
  return registered.find(template=>template.key===key);
}
export function templateForAddress(slug){
  if(typeof slug!=='string')return;
  const match=slug.match(/^([a-z0-9-]+)-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
  if(match)return registered.find(template=>template.prefix===match[1]);
}
