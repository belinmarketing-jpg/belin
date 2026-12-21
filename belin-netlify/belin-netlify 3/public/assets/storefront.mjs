export const featuredTemplates = [{
  id: 'belin-clean', tone:'mint',
  setup:'Домен и хостинг на первый год входят в стоимость. Сопровождение с запуска — 329 ₽ в месяц. По желанию адаптируем под бренд за 5 000 ₽. Продление домена оплачивается отдельно.',
  annual:{start:7000,monthly:329,adaptation:5000,includes:'Домен и хостинг на первый год включены. Сопровождение оплачивается с момента запуска.'},
  title: 'Clean', category: 'Клининг',
  description: 'Клиент выбирает тип уборки, вводит площадь и видит расчёт. Владелец меняет услуги и цены в редакторе и получает заявки в кабинете.',
  price: '7 000 ₽', image: '/assets/clean-preview-desktop.webp',
  demo_url: '/templates/clean/demo/', details_url: '/templates/clean/', preview_base: '/assets/clean-preview-', published: true
}, {
  id: 'belin-sloy', tone:'sand', title: 'СЛОЙ', category: 'Мебель на заказ',
  description: 'Покупатель смотрит работы мастерской, выбирает тип мебели, указывает размеры и записывается на замер.',
  price: 'По запросу', image: '/assets/sloy-preview-desktop.webp',
  demo_url: '/templates/sloy/demo/', details_url: '/templates/sloy/demo/', preview_base: '/assets/sloy-preview-', published: true
}, {
  id: 'belin-rosa', tone:'rose', title: 'РОСА', category: 'Цветы и подарки',
  description: 'Покупатель выбирает букет, добавляет открытку и оформляет заказ с доставкой или самовывозом.',
  price: 'По запросу', image: '/assets/rosa-store-preview-desktop.webp',
  demo_url: '/templates/rosa/demo/', details_url: '/templates/rosa/demo/', preview_base: '/assets/rosa-store-preview-', published: true
}];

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
const folded=value=>String(value??'').trim().normalize('NFC').toLocaleLowerCase('ru');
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
      for(const field of ['category','description','price']){
        if(typeof row[field]==='string'&&row[field].trim())entry[field]=row[field].trim();
      }
      if(entry.annual&&entry.price.replace(/\s/g,'')!==base.price.replace(/\s/g,'')){
        delete entry.annual;
        delete entry.setup;
      }
      result.set(key,entry);
    }else{
      delete row.annual;delete row.setup;
      result.set(key,row);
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
  const preview=src?`<img src="${esc(src)}" width="1280" height="790" alt="" loading="lazy">`:`<span class="template-placeholder">${title}</span>`;
  return `<article class="template-card" data-template="${esc(templateKey(t))}" data-tone="${esc(t.tone||'ice')}">
    <div class="template-preview"><a href="${esc(details)}" data-template-details aria-label="Открыть шаблон ${title}">${preview}</a></div>
    <div class="template-body"><small>${esc(t.category||'Готовый сайт')}</small><h2>${title}</h2><p>${esc(t.description)}</p>
    <div class="template-price">${esc(t.price||'По запросу')}</div><div class="template-actions">
    <a data-template-details href="${esc(details)}">Подробнее</a>
    ${demo?`<a data-template-demo href="${esc(demo)}" target="_blank" rel="noopener noreferrer">Открыть демо ↗</a>`:''}
    <a class="buy" data-template-order href="${esc(enquiryURL('template',t.title))}">Заказать ↗</a></div></div></article>`;
}
