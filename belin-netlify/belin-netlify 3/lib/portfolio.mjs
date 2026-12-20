import {journalRow} from './journal.mjs';
import {randomUUID} from 'node:crypto';
import catalog from '../data/cases.mjs';
import outlines from '../data/case-outlines.json' with {type:'json'};

// One always-private journal, not a row per revision. sort is the compare-and-swap
// version. A null value suppresses a seed on every subsequent deploy. No writes on GET.
export const journalId=-20261217;
const marker='BELIN / portfolio / 1';
const themes=['inzheks','paths','kadro','kris','scan','tss','show','zarya','passport','wear','white','rose','people','cars','complex','clean','restart','sloy','templates','studio','plain'];
const types=['text','image','gallery','video','steps','result','metric','link'];
function check(ok,message,status=400) {
  if(!ok) throw Object.assign(new Error(message), {caseStatus:status});
}
const str=(v,max=240)=>{
  const s=typeof v==='string'?v.trim():'';
  check(s.length<=max,'Слишком длинное поле. Лимит '+max+' символов.');
  return s;
};
export function url(v,strict=true){
  const s=str(v,2048);
  if(!s)return '';
  if(!/[\s\\\u0000-\u001f<>"\x60]/.test(s)&&!s.startsWith('//')){
    if(s.startsWith('/'))return s;
    try{const u=new URL(s);if(u.protocol==='https:' && !u.username && !u.password)return u.href}catch{}
  }
  check(!strict,'Укажите адрес HTTPS или путь от корня сайта.');
  return '';
}
function list(values,max){
  check(Array.isArray(values)&&values.length<=max,'Допускается до '+max+' элементов.');
  return values;
}
const names=v=>[...new Set(list(v||[],16).map(s=>str(s,55)).filter(Boolean))];
function normalizeBlock(b,publish){
  check(b&&types.includes(b.type),'Неизвестный тип блока.');
  const type=b.type,title=str(b.title),body=str(b.body,6500),out={type,title};
  if(['text','result','steps'].includes(type)){
    out.body=body;
    check(!publish||body,'Заполните текстовый блок.');
  }else if(type==='metric'){
    out.value=str(b.value,90);
    check(!publish||(title&&out.value),'Заполните показатель и его подпись.');
  }else if(type==='gallery'){
    out.items=list(b.items||[],24).map(i=>({src:url(i?.src),alt:str(i?.alt,300)}));
    check(!publish||(out.items.length&&out.items.every(x=>x.src&&x.alt)),'У каждого изображения галереи должны быть адрес и описание.');
  }else{
    out.src=url(b.src);out.alt=str(b.alt,300);
    check(!publish||(out.src&&(type==='link'?title:out.alt)),'Добавьте файл или ссылку и описание.');
    if(type==='video')out.poster=url(b.poster);
  }
  return out;
}
export function normalize(raw,id,preview=false){
  const published=!preview&&raw.published===true;
  const slug=str(raw.slug,84).toLowerCase();
  check(!slug||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),'Адрес состоит из латинских букв, цифр и дефисов.');
  const c={id,slug,published,title:str(raw.title,154),client:str(raw.client,100),kind:str(raw.kind,40),
    categories:names(raw.categories),tags:names(raw.tags),theme:themes.includes(raw.theme)?raw.theme:'plain',
    summary:str(raw.summary,750),result:str(raw.result,1400),url:url(raw.url),cover:url(raw.cover),
    alt:str(raw.alt,300),mobile:url(raw.mobile),seoTitle:str(raw.seoTitle),seoDescription:str(raw.seoDescription,750),
    ogImage:url(raw.ogImage),featured:raw.featured===true,sort:Number(raw.sort||0),notes:str(raw.notes,3000),
    blocks:list(raw.blocks||[],60).map(b=>normalizeBlock(b,published))};
  check(Number.isSafeInteger(c.sort)&&Math.abs(c.sort)<1e8,'Укажите целое число в поле порядка.');
  check(c.title||preview,'Укажите название проекта.');
  check(!published||(c.slug&&c.client&&c.kind&&c.categories.length&&c.tags.length&&c.cover&&c.alt&&c.summary&&c.blocks.length),
    'Для публикации нужны адрес, бренд, формат, категория, теги, задача, обложка, её описание и хотя бы один блок.');
  return c;
}
function legacy(row){
  const id='old-'+row.id;
  const client=String(row.title||'Проект').slice(0,100);
  const summary=String(row.description||'').slice(0,750);
  const safe=v=>typeof v==='string'&&v.length<2049?url(v,false):'';
  return {id,slug:'project-'+Math.abs(row.id),client,title:client,categories:[row.category||'Портфолио'],tags:[],
    kind:'Архив',summary,cover:safe(row.image),alt:client,url:safe(row.url),sort:row.sort||0,
    theme:'plain',published:row.published===true,blocks:row.description?.length>750?[{type:'text',title:'О проекте',body:row.description}]:[]};
}
export function collection(rows){
  const journal=rows.find(r=>Number(r.id)===journalId);
  let changes={};
  if(journal){
    if(journal.published!==false||journal.title!==marker||!Number.isInteger(journal.sort)||journal.sort<=0)throw Error('Unexpected portfolio row');
    changes=JSON.parse(journal.description);
    if(!changes||Array.isArray(changes)||typeof changes!=='object')throw Error('Invalid portfolio revision');
  }
  const map=new Map(catalog.map(c=>[c.id,c]));
  // Completed outlines use stable public seed IDs. Retain any admin revision instead.
  const promoted={'outline-130':'seed-belin-ai-free-search','outline-131':'seed-belin-display','outline-132':'seed-belin-platform'};
  for(const [index,d] of outlines.entries()){
    if(promoted[d.id]){
      if(Object.hasOwn(changes,d.id))map.delete(promoted[d.id]);
      continue;
    }
    map.set(d.id,{kind:'',sort:1000+index*10,categories:[],tags:[],blocks:[],slug:'',...d,published:false});
  }
  for(const row of rows)if(Number(row.id)!==journalId&&Number(row.id)!==journalRow){
    const c=legacy(row);map.set(c.id,c);
  }
  for(const [id,value] of Object.entries(changes)){
    if(value===null)map.delete(id);
    else map.set(id,normalize(value,id));
  }
  // Preserve user revisions while removing internal showcases from the public index.
  for(const id of ['seed-belin-studio','seed-belin-templates','seed-belin-merch','outline-106']){
    const record=map.get(id);
    if(record)map.set(id,{...record,published:false});
  }
  const clean=map.get('seed-belin-clean');
  if(clean?.slug==='belin-clean')map.set(clean.id,{...clean,slug:'clean',client:'Clean',kind:'Концепт'});
  const entries=[...map.values()].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||a.sort-b.sort||a.id.localeCompare(b.id));
  const visible=entries.filter(c=>c.published===true).map(({notes,...c})=>c);
  return {version:journal?.sort||0,changes,entries,visible};
}
export async function readPortfolio(db){
  const {data,error}=await db.from('projects').select('id,title,category,description,image,url,sort,published').neq('id',journalRow).order('id');
  if(error)throw error;
  return collection(data||[]);
}
export function summaries(items){
  return items.map(c=>({id:c.id,title:c.client,headline:c.title,kind:c.kind,theme:c.theme,mobile:c.mobile,alt:c.alt,featured:c.featured,category:c.categories.join(' · '),description:c.summary,image:c.cover,
    url:'/cases/'+c.slug,slug:c.slug,sort:c.sort,published:true}));
}
export async function savePortfolio(db,req,remove=false){
  const state=await readPortfolio(db);
  const stale='Список изменился. Обновите страницу перед повторной записью.';
  check(req.version===state.version,stale,409);
  const id=req.id||randomUUID();
  check(!req.id||state.entries.some(c=>c.id===id),'Кейс не найден.',404);
  const changes={...state.changes};
  if(remove){
    check(req.id&&req.confirm===true,'Подтвердите удаление.');
    if(id.startsWith('seed-')||id.startsWith('old-')||id.startsWith('outline-'))changes[id]=null;
    else delete changes[id];
  }else{
    check(!req.item?.published||!['outline-106','seed-belin-studio','seed-belin-templates','seed-belin-merch'].includes(id),'Публикация этого материала закрыта.',403);
    const c=normalize(req.item||{},id);
    check(!c.slug||!state.entries.some(x=>x.slug===c.slug&&x.id!==id),'Этот адрес уже занят.',409);
    changes[id]=c;
  }
  const description=JSON.stringify(changes);
  check(Buffer.byteLength(description)<2000000,'Достигнут лимит данных портфолио. Храните файлы в медиатеке.',413);
  const payload={description,sort:state.version+1,published:false};
  const query=state.version
    ? db.from('projects').update(payload).eq('id',journalId).eq('title',marker).eq('published',false).eq('sort',state.version)
    : db.from('projects').insert({...payload,id:journalId,title:marker});
  const {data,error}=await query.select('id');
  check(error?.code!=='23505',stale,409);
  if(error)throw error;
  check(data?.length===1,stale,409);
  return {ok:true,id,version:payload.sort};
}
