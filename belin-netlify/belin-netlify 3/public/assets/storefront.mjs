// BELIN template pricing is based on format. A multi-page shop pays the supplement once.
const baseFee=7000, supplement=5000, monthly=329, adaptation=5000;
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'}).replace(/[\u00a0\u202f]/g,' ')+' ₽';
export function templateTerms({format='single',multipage=false,shop=false}={}){
  const extended=multipage||shop||format==='shop'||format==='multi';
  const start=baseFee+(extended?supplement:0);
  const includes='Домен и хостинг на первый год включены. Сопровождение оплачивается с запуска. Продление домена отдельно.';
  const annual={start,monthly,adaptation,includes};
  const setup='Домен и хостинг на первый год включены. Сопровождение с запуска — '+rub(monthly)+' в месяц. По желанию адаптируем под бренд за '+rub(adaptation)+'. Продление домена оплачивается отдельно.';
  return {price:rub(start),setup,annual};
}

export const featuredTemplates = [{
  id: 'belin-clean', tone:'mint',
  title: 'Clean', category: 'Клининг',
  description: 'Клиент смотрит список работ по комнатам и считает стоимость уборки с допуслугами. Владелец меняет цены и получает заявки в кабинете.',
  format:'single', image: '/assets/clean-preview-desktop.webp',
  demo_url: '/templates/clean/demo/', details_url: '/templates/clean/', preview_base: '/assets/clean-preview-', published: true
}, {
  id: 'belin-sloy', tone:'sand', title: 'СЛОЙ', category: 'Мебель на заказ',
  description: 'Покупатель задаёт размеры и отделку, видит эскиз снаружи и внутри, скачивает расчёт и записывается на замер.',
  format:'single', image: '/assets/sloy-preview-desktop.webp',
  demo_url: '/templates/sloy/demo/', details_url: '/templates/sloy/demo/', preview_base: '/assets/sloy-preview-', published: true
}, {
  id: 'belin-rosa', tone:'rose', title: 'РОСА', category: 'Цветы и подарки',
  description: 'Подбор букета по настроению и бюджету, каталог с сортировкой по цене, открытка с предпросмотром и выбор доставки.',
  format:'shop', image: '/assets/rosa-store-preview-desktop.webp',
  demo_url: '/templates/rosa/demo/', details_url: '/templates/rosa/demo/', preview_base: '/assets/rosa-store-preview-', published: true
}, {
  id:'belin-proem', tone:'lime', title:'Проём', category:'Ремонт квартир', format:'single',
  description:'Клиент сравнивает интерьер до и после ремонта, выбирает отделку и получает расчёт работ и материалов по площади квартиры.',
  image:'/assets/proem-preview-desktop.webp', preview_base:'/assets/proem-preview-',
  demo_url:'/templates/proem/demo/', details_url:'/templates/proem/', published:true
}, {
  id:'belin-hod', tone:'red', title:'Ход', category:'Автосервис', format:'single',
  description:'Водитель выбирает класс машины и работы, видит стоимость запчастей и время ремонта. Готовый план визита можно скачать или отправить мастеру.',
  image:'/assets/hod-preview-desktop.webp', preview_base:'/assets/hod-preview-',
  demo_url:'/templates/hod/demo/', details_url:'/templates/hod/', published:true
}, {
  id:'belin-krug', tone:'sand', title:'Круг', category:'Шиномонтаж', format:'single',
  description:'Водитель вводит маркировку шин или выбирает диаметр диска. Сайт считает замену, балансировку и хранение на нужное число месяцев.',
  image:'/assets/krug-preview-desktop.webp', preview_base:'/assets/krug-preview-',
  demo_url:'/templates/krug/demo/', details_url:'/templates/krug/', published:true
}, {
  id:'belin-mimoza', tone:'rose', title:'Мимоза', category:'Салон красоты', format:'single',
  description:'Клиент выбирает процедуры и мастеров. Сайт составляет план визита без пауз, показывает время окончания и общую стоимость.',
  image:'/assets/mimoza-preview-desktop.webp', preview_base:'/assets/mimoza-preview-',
  demo_url:'/templates/mimoza/demo/', details_url:'/templates/mimoza/', published:true
}, {
  id:'belin-dubl', tone:'ice', title:'Дубль', category:'Барбершоп', format:'single',
  description:'Один гость или двое выбирают стрижки. Сайт находит общее время у разных барберов, показывает стоимость и время окончания для каждого.',
  image:'/assets/dubl-preview-desktop.webp', preview_base:'/assets/dubl-preview-',
  demo_url:'/templates/dubl/demo/', details_url:'/templates/dubl/', published:true
}, {
  id:'belin-bort', tone:'ice', title:'Борт', category:'Грузоперевозки', format:'single',
  description:'Подбор машины по габаритам и весу. На схеме видно, как поместится груз, а в расчёте — сколько стоят машина, грузчики и выезд за город.',
  image:'/assets/bort-preview-desktop.webp', preview_base:'/assets/bort-preview-',
  demo_url:'/templates/bort/demo/', details_url:'/templates/bort/', published:true
}, {
  id:'belin-takt', tone:'sand', title:'Такт', category:'Окна', format:'single',
  description:'Посетитель задаёт размеры окна, выбирает открывающиеся створки и видит, как меняются чертёж и цена. Смету можно скачать для замерщика.',
  image:'/assets/takt-preview-desktop.webp', preview_base:'/assets/takt-preview-',
  demo_url:'/templates/takt/demo/', details_url:'/templates/takt/', published:true
}, {
  id:'belin-luch', tone:'sand', title:'Луч', category:'Фотостудия', format:'single',
  description:'Аренда зала для фото и видео. Клиент выбирает часы, размер команды и свет, видит разбивку стоимости и сохраняет расчёт до бронирования.',
  image:'/assets/luch-preview-desktop.webp', preview_base:'/assets/luch-preview-',
  demo_url:'/templates/luch/demo/', details_url:'/templates/luch/', published:true
}, {
  id:'belin-faza', tone:'lime', title:'Фаза', category:'Электромонтаж', format:'single',
  description:'Сайт электрика с расчётом работ по комнатам. Клиент указывает розетки, выключатели и светильники, видит минимум заказа и скачивает смету.',
  image:'/assets/faza-preview-desktop.webp', preview_base:'/assets/faza-preview-',
  demo_url:'/templates/faza/demo/', details_url:'/templates/faza/', published:true
}, {
  id:'belin-potok', tone:'mint', title:'Поток', category:'Сантехника', format:'single',
  description:'Сайт сантехника с планировщиком визита. Клиент выбирает приборы и демонтаж, видит цену и время окончания работ, скачивает список для мастера.',
  image:'/assets/potok-preview-desktop.webp', preview_base:'/assets/potok-preview-',
  demo_url:'/templates/potok/demo/', details_url:'/templates/potok/', published:true
}, {
  id:'belin-zheltok', tone:'sand', title:'Желток', category:'Кафе', format:'single',
  description:'Сайт кафе с электронным меню. Гости выбирают завтраки и напитки, делят счёт на компанию до копейки и сохраняют список для официанта.',
  image:'/assets/zheltok-preview-desktop.webp', preview_base:'/assets/zheltok-preview-',
  demo_url:'/templates/zheltok/demo/', details_url:'/templates/zheltok/', published:true
}, {
  id:'belin-krut', tone:'ice', title:'Крут', category:'Доставка еды', format:'shop',
  description:'Сайт пиццерии с конструктором из двух половин. Покупатель собирает корзину и видит стоимость доставки по районам.',
  image:'/assets/krut-preview-desktop.webp', preview_base:'/assets/krut-preview-',
  demo_url:'/templates/krut/demo/', details_url:'/templates/krut/', published:true
}, {
  id:'belin-kontur', tone:'sand', title:'Контур', category:'Строительство', format:'single',
  description:'Сайт для строительства каркасных домов. Клиент сравнивает две комплектации, добавляет террасу и доставку, скачивает смету.',
  image:'/assets/kontur-preview-desktop.webp', preview_base:'/assets/kontur-preview-',
  demo_url:'/templates/kontur/demo/', details_url:'/templates/kontur/', published:true
}, {
  id:'belin-smena', tone:'sand', title:'Смена', category:'Аренда инструмента', format:'single',
  description:'Сайт пункта проката. Выбор инструмента, расчёт стоимости по суткам, скидка за срок и возвратный залог.',
  image:'/assets/smena-preview-desktop.webp', preview_base:'/assets/smena-preview-',
  demo_url:'/templates/smena/demo/', details_url:'/templates/smena/', published:true
}, {
  id:'belin-ritm', tone:'ice', title:'Ритм', category:'Фитнес', format:'single',
  description:'Сайт студии сайкла. Посетитель составляет расписание тренировок и сравнивает стоимость абонементов с разовыми визитами.',
  image:'/assets/ritm-preview-desktop.webp', preview_base:'/assets/ritm-preview-',
  demo_url:'/templates/ritm/demo/', details_url:'/templates/ritm/', published:true
}].map(t=>({...t,...templateTerms(t)}));

export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function safeURL(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}

export function enquiryURL(kind, title) {
  return '/?' + new URLSearchParams({[kind === 'template' ? 'template' : 'service']: String(title).slice(0, 100)}) + '#contacts';
}

// Template metadata belongs to the individual product. A new public record does
// not inherit another product's demo, price components or editor capabilities.
const folded=value=>String(value??'').trim().normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё','е');
const bundled=new Map(featuredTemplates.map(t=>[folded(t.title),t]));
export function mergeTemplates(rows = []) {
  const result=new Map(featuredTemplates.map(t=>[folded(t.title),{...t}]));
  for(const source of rows){
    if(!source||source.published===false||!folded(source.title))continue;
    const title=String(source.title).trim(),short=title.replace(/^BELIN\s+/i,'');
    const base=bundled.get(folded(short));
    const key=folded(base?.title||title);
    const row={...source,title};
    if(base){
      const entry={...base};
      for(const field of ['category','description']){
        if(typeof row[field]==='string'&&row[field].trim())entry[field]=row[field].trim();
      }
      result.set(key,entry);
    }else{
      // The current admin schema stores the format selection in the price column.
      const extended=String(row.price||'').replace(/[\s₽]/g,'')===String(baseFee+supplement);
      const format=row.format||(row.shop?'shop':row.multipage||extended?'multi':'single');
      result.set(key,{...row,format,...templateTerms({...row,format})});
    }
  }
  return [...result.values()];
}

export const templateKey=t=>folded(t.title);
export const templateCatalogURL=t=>t?'/templates?'+new URLSearchParams({q:t.title})+'#template-catalog':'/templates';
export const templatePreview=(t,device='desktop')=>safeURL(t.preview_base?t.preview_base+device+'.webp':t.image);

export function templateCard(t){
  const esc=escapeHTML,src=templatePreview(t),demo=safeURL(t.demo_url),details=safeURL(t.details_url)||demo||enquiryURL('template',t.title);
  const title=esc(t.title);
  const dim=['belin-proem','belin-hod','belin-krug','belin-mimoza','belin-dubl','belin-bort','belin-takt','belin-luch','belin-faza','belin-potok','belin-zheltok','belin-krut','belin-kontur','belin-smena','belin-ritm'].includes(t.id)?'width="1440" height="920"':'width="1280" height="790"';
  const base=bundled.get(templateKey(t));
  const responsive=base?.preview_base && src===templatePreview(base)
    ? `srcset="${esc(base.preview_base)}card.webp 720w, ${esc(src)} ${dim.includes('1440')?1440:1280}w" sizes="(max-width:680px) 94vw, (max-width:930px) 46vw, 31vw"` : '';
  const preview=src?`<img src="${esc(src)}" ${responsive} ${dim} alt="" loading="lazy">`:`<span class="template-placeholder">${title}</span>`;
  return `<article class="template-card" data-template="${esc(templateKey(t))}" data-tone="${esc(t.tone||'ice')}">
    <div class="template-preview"><a href="${esc(details)}" data-template-details aria-label="Открыть шаблон ${title}">${preview}</a></div>
    <div class="template-body"><small>${esc(t.category||'Готовый сайт')}</small><h2>${title}</h2><p>${esc(t.description)}</p>
    <div class="template-price">${esc(t.price||'По запросу')}</div><div class="template-actions">
    <a data-template-details href="${esc(details)}">Подробнее</a>
    ${demo?`<a data-template-demo href="${esc(demo)}" target="_blank" rel="noopener noreferrer">Открыть демо ↗</a>`:''}
    <a class="buy" data-template-order href="${esc(enquiryURL('template',t.title))}">Заказать ↗</a></div></div></article>`;
}
