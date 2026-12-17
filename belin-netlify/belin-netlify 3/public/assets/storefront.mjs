export const featuredTemplates = [{
  id: 'belin-clean', title: 'Clean', category: 'Клининг',
  description: 'Услуги, калькулятор стоимости, форма заявки и редактор сайта. Домен и хостинг на первый год включены. Сопровождение и дальнейший хостинг — 329 ₽/мес с запуска сайта. Адаптация и настройка — +5 000 ₽. Продление домена оплачивается отдельно.',
  price: '7 000 ₽', image: '/assets/clean-preview-desktop.webp',
  demo_url: '/templates/clean/demo/', details_url: '/templates/clean/', preview_base: '/assets/clean-preview-', published: true
}, {
  id: 'belin-sloy', title: 'СЛОЙ', category: 'Мебель на заказ',
  description: 'Шаблон сайта мебельной мастерской с каталогом услуг, портфолио, квизом по размерам и формой записи на замер.',
  price: 'По запросу', image: '/templates/sloy/demo/media/hero.webp',
  demo_url: '/templates/sloy/demo/', details_url: '/templates/sloy/demo/', preview_base: '/assets/sloy-preview-', published: true
}, {
  id: 'belin-rosa', title: 'РОСА', category: 'Цветы и подарки',
  description: 'Интернет-магазин цветов с каталогом по категориям, карточками букетов, акциями и корзиной. В оформлении можно выбрать доставку или самовывоз и добавить открытку.',
  price: 'По запросу', image: '/assets/rosa-preview-desktop.webp',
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

export function mergeTemplates(rows = []) {
  const result = [...featuredTemplates];
  for (const source of rows) {
    const row={...source};
    const original=String(source.title||'').trim();
    row.title=original.replace(/^BELIN\s+(?=Clean$|РОСА$|СЛОЙ$)/i,'');
    if(source.description) row.description=source.description.replace(/BELIN\s+(Clean|РОСА|СЛОЙ)(?=\s|$|[.,])/gi,'$1');
    if (row.published === false) continue;
    const index = result.findIndex(item => String(item.title).trim().toLowerCase() === String(row.title).trim().toLowerCase());
    if (index < 0) result.push(row);
    else result[index] = {...result[index], ...row, id: result[index].id, title:result[index].title, preview_base:result[index].preview_base, details_url: result[index].details_url, demo_url:result[index].demo_url, image: result[index].image};
  }
  return result;
}
