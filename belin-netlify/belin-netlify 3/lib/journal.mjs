import {randomUUID} from 'node:crypto';
import stories from '../data/journal.json' with {type:'json'};
import {safeURL} from '../public/assets/storefront.mjs';

// A single private revision, separate from the portfolio marker. No schema change
// or client database grants. No mutation until the first authenticated save.
export const journalRow=-20261220;
const tag='BELIN:journal:v1';
export const topics=['Исследования','Веб-разработка','Маркетинг','Дизайн','Автоматизация','Бизнес','Разборы проектов','Внутренняя кухня студии'];
export const pathFor=a=>'/blog/'+a.slug;
const check=(condition,message,journalStatus=400)=>{
  if(!condition)throw Object.assign(new Error(message),{journalStatus});
};
const stale='Редакция журнала изменилась в другом окне. Скопируйте свой текст и обновите список.';
const reserved=new Set(['feed','rss','index','preview','admin','draft','search','saved']);
const slugOK=s=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&!reserved.has(s);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date());
export function picture(s){
  if(typeof s!=='string')return '';
  if(/^\/assets\/(?:cases\/|journal\/)?[a-z0-9][a-z0-9_-]*\.(?:webp|avif|jpe?g|png)$/i.test(s))return s;
  if(!process.env.SUPABASE_URL||!safeURL(s)||!s.startsWith('https://'))return '';
  try{
    const u=new URL(s);
    if(u.origin===new URL(process.env.SUPABASE_URL).origin&&/^\/storage\/v1\/object\/public\/site-assets\/[a-zA-Z0-9_-]+\.(?:avif|png|jpe?g|webp)$/.test(u.pathname)&&!u.search&&!u.hash)return u.href;
  }catch{}
  return '';
}
export function normalizeArticle(value={},strict=false){
  const item={};
  for(const [key,limit] of Object.entries({slug:90,title:145,category:60,author:90,description:290,intro:480,cover:1024,alt:200,widget:32,body:48000,ctaTitle:105,ctaText:360,ctaAction:64,ctaURL:500})){
    const raw=value?.[key]??'';
    check(typeof raw==='string'&&raw.length<=limit,'Проверьте длину поля «'+key+'». Максимум '+limit+' знаков.');
    item[key]=raw.trim().replaceAll('\r\n','\n');
  }
  check(item.title,'Укажите заголовок статьи.');
  check(topics.includes(item.category),'Выберите рубрику.');
  check(['','budget','platform','leads','cities','window','delivery'].includes(item.widget),'Выберите доступный интерактивный блок.');
  check(!item.slug||slugOK(item.slug),'Используйте латинские буквы в нижнем регистре, цифры и дефисы.');
  check(!item.cover||picture(item.cover),'Используйте обложку из медиатеки BELIN.');
  check(!item.ctaURL||(safeURL(item.ctaURL)&&item.ctaURL.startsWith('/')),'Укажите путь страницы BELIN со знаком / в начале.');
  for(const m of item.body.matchAll(/!?\[[^\]\n]+\]\(([^)\n]+)\)/g)){
    check(m[0][0]==='!'?picture(m[1]):safeURL(m[1]),'Проверьте адрес иллюстрации или ссылки в тексте.');
  }
  if(strict){
    check(item.slug&&item.author&&item.cover&&item.alt&&item.intro&&item.body,'Заполните адрес, авторство, обложку с описанием, вводный абзац и текст.');
    check(/^## \S/m.test(item.body),'Добавьте в текст раздел с заголовком через ## и пробел.');
    const minSections={platform:4,leads:5}[item.widget];
    if(minSections)check((item.body.match(/^## \S/gm)||[]).length>=minSections,'Для ссылок практикума добавьте разделы с ##. Минимальное количество — '+minSections+'.');
    if(item.ctaTitle||item.ctaText||item.ctaAction||item.ctaURL)check(item.ctaTitle&&item.ctaAction&&item.ctaURL,'Дополните блок в конце статьи или очистите его поля.');
  }
  return item;
}

export function edition(row){
  const records=new Map(stories.map(s=>[s.id,{id:s.id,live:s,draft:null}]));
  let changes={},version=0;
  if(row){
    if(row.title!==tag||row.published!==false||!Number.isSafeInteger(row.sort)||row.sort<=0)throw Error('Unexpected journal revision');
    changes=JSON.parse(row.description);
    if(!changes||Array.isArray(changes)||typeof changes!=='object')throw Error('Invalid revision');
    version=row.sort;
    for(const [id,v] of Object.entries(changes)){
      if(!/^[a-z0-9-]+$/.test(id)||v.id!==id||(!v.live&&!v.draft))throw Error('Invalid journal item');
      records.set(id,v);
    }
  }
  const entries=[...records.values()];
  const articles=entries.filter(r=>r.live).map(r=>r.live).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
  return {version,entries,changes,articles};
}
export async function readJournal(db){
  const {data,error}=await db.from('projects').select('id,title,published,sort,description').eq('id',journalRow).maybeSingle();
  if(error)throw error;
  return edition(data);
}

export async function writeJournal(db,req){
  const current=await readJournal(db);
  check(req?.version===current.version,stale,409);
  check(['draft','publish','withdraw'].includes(req.action),'Неизвестное действие.');
  const old=current.entries.find(a=>a.id===req.id);
  check(!req.id||old,'Статья не найдена.',404);
  const id=old?.id||randomUUID();
  let next;
  if(req.action==='withdraw'){
    check(!!old?.live,'Статья уже снята.');
    next={id,live:null,draft:old.draft||old.live,original:old.live.slug,first:old.live.publishedAt};
  }else{
    const publish=req.action==='publish';
    const item=normalizeArticle(req.item,publish);
    const original=old?.live?.slug||old?.original;
    check(!original||original===item.slug,'У опубликованного материала нельзя менять адрес.');
    check(!item.slug||!current.entries.some(r=>r.id!==id&&[r.live?.slug,r.draft?.slug].includes(item.slug)),'Такой адрес уже занят.',409);
    const article={...item,id};
    if(publish){
      article.publishedAt=old?.live?.publishedAt||old?.first||today();
      article.updatedAt=today();
      next={id,live:article,draft:null};
    }else next={...old,id,live:old?.live||null,draft:article};
  }
  const description=JSON.stringify({...current.changes,[id]:next});
  check(Buffer.byteLength(description)<1900000,'Редакция достигла лимита. Свяжитесь с разработчиком.',413);
  const payload={description,published:false,sort:current.version+1};
  const query=current.version
    ?db.from('projects').update(payload).eq('id',journalRow).eq('title',tag).eq('published',false).eq('sort',current.version)
    :db.from('projects').insert({...payload,id:journalRow,title:tag});
  const {data,error}=await query.select('id');
  check(error?.code!=='23505',stale,409);
  if(error)throw error;
  check(data?.length===1,stale,409);
  return {ok:true,id,version:payload.sort};
}
