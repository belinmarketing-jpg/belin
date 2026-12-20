import {escapeHTML as esc, enquiryURL} from './storefront.mjs';

// Each card uses the same service (and contact link) as the full price list.
const groups = [
  ['tilda','Лендинги',[
    [1,'Базовый','Для одной услуги','Адаптивные блоки Tilda','Форма заявки','Ваши тексты и фото'],
    [2,'Под рекламу','Для рекламной кампании','Сценарий страницы','Дизайн в Zero Block','Формы, аналитика и CRM'],
    [3,'Имиджевый','Для презентации бренда','Авторская композиция','Анимация и интерактив','Адаптация под разные экраны']
  ],2],
  ['sites','Сайты компаний',[
    [7,'WordPress','Для частых обновлений','Разделы услуг и новостей','Роли для редакторов','Формы и базовая SEO-подготовка'],
    [4,'Tilda','Для презентации компании','До 10 страниц','Навигация по разделам','Единая система блоков'],
    [5,'Tilda с арт-дирекцией','Для выразительной подачи','Авторская главная страница','Анимация','Модули для внутренних страниц']
  ],4],
  ['brand','Брендинг',[
    [41,'Логотип','Если нужен знак','Две концепции на выбор','Два раунда правок','Проверка на экране и в печати'],
    [43,'Логобук и стиль','Если логотип уже есть','Правила использования знака','Палитра и шрифты','Графические приёмы'],
    [44,'Логотип и стиль','Весь комплект с нуля','Разработка логотипа','Логобук с примерами','Палитра, шрифты и графика']
  ],44],
  ['identity','Носители',[
    [46,'10 элементов','Для старта','Простые носители','Деловые материалы','Список по согласованию'],
    [47,'20 элементов','Для отдела продаж','Документы компании','Материалы для презентаций','Макеты для общения с клиентами'],
    [48,'30 элементов','Для нескольких отделов','Единое оформление','Разные каналы коммуникации','Макеты и их адаптации']
  ],48],
  ['seo','SEO',[
    [51,'Лендинг','Одна страница','Техническая проверка','Структура блоков','Оптимизация содержания'],
    [52,'Сайт компании','Несколько направлений','Запросы для страниц услуг','Работа со структурой','Техническая оптимизация'],
    [53,'Интернет-магазин','Большой каталог','Разделы и категории','Карточки товаров','Проверка индексации']
  ],52]
];
const names = new Map([
  [1,"Лендинг на Tilda"],
  [2,"Продающий лендинг на Tilda"],
  [3,"Креативный лендинг на Tilda"],
  [4,"Корпоративный сайт на Tilda"],
  [5,"Корпоративный сайт на Tilda с дизайнерской главной"],
  [7,"Корпоративный сайт на WordPress"],
  [41,"Создание логотипа"],
  [43,"Логобук и айдентика"],
  [44,"Логотип, логобук, айдентика"],
  [46,"Фирменный стиль — 10 элементов"],
  [47,"Фирменный стиль — 20 элементов"],
  [48,"Фирменный стиль — 30 элементов"],
  [51,"SEO лендинга"],
  [52,"SEO корпоративного сайта"],
  [53,"SEO интернет-магазина"]
]);
function amount(row){
  // Starting prices, ranges and recurring charges are never added together.
  if (!row || row.price_note || !/^\d{1,3}(?:[ \u00a0\u202f]\d{3})* ₽$/u.test(row.price)) return null;
  const n=Number(row.price.replace(/\D/g,''));
  return Number.isSafeInteger(n) && n>0 ? n : null;
}
const rub=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽';

export function offerData(rows){
  const valid=new Map(rows.filter(r=>r.published!==false && names.get(r.id)===r.title).map(r=>[r.id,r]));
  const notes=new Map();
  const [logo,style,bundle]=[41,43,44].map(id=>amount(valid.get(id)));
  if(logo && style && bundle && logo+style>bundle){
    notes.set(44, {value:'Выгода '+rub(logo+style-bundle),detail:'По отдельности '+rub(logo+style)});
  }
  for(const [id,count] of [[46,10],[47,20],[48,30]]){
    const value=amount(valid.get(id));
    if(value && value%count===0) notes.set(id,{value:rub(value/count)+' за элемент',detail:'В среднем в составе пакета'});
  }
  return {valid,notes};
}

function card([id,title,label,...features],active,offers){
  const row=offers.valid.get(id),note=offers.notes.get(id);
  const monthly=row.price.endsWith(' в месяц');
  const price=row.price.replace(/ в месяц$/,'');
  const details=note?`<div class="plan-gain"><b>${esc(note.value)}</b><small>${esc(note.detail)}</small></div>`:'';
  return `<article class="plan${active?' plan-focus':''}" data-plan="${id}">
    <small>${esc(label)}</small><h3>${esc(title)}</h3>
    <div class="plan-price"><strong>${esc(price)}</strong>${monthly?' <small>в месяц</small>':''}</div>
${row.price_note?'<p>'+esc(row.price_note)+'</p>':''}
    <ul>${features.map(f=>' <li>'+esc(f)+'</li>').join('')}</ul>
${details}
    <a href="${esc(enquiryURL('service',row.title))}" aria-label="Обсудить услугу «${esc(row.title)}»">Обсудить проект <span aria-hidden="true">↗</span></a>
  </article>`;
}

export function comparisonHTML(offers,selected='tilda'){
  const available=groups.filter(([, ,plans])=>plans.every(([id])=>offers.valid.has(id)));
  if(!available.length)return '';
  const shown=available.find(([key])=>key===selected)||available[0];
  const buttons=available.map(([key,label])=>`<button type="button" aria-controls="plan-list" aria-pressed="${shown[0]===key}" data-compare="${key}">${esc(label)}</button>`).join('');
  return `<div class="plan-head"><h2>Сравните варианты</h2><a class="stroke" href="#catalog">Все услуги ↓</a></div>
    <div class="plan-tabs" role="group" aria-label="Что сравнить" hidden>${buttons}</div>
    <div class="plan-list" id="plan-list" aria-live="polite">${planCards(offers,shown[0])}</div>`;
}

export function planCards(offers,key){
  const entry=groups.find(g=>g[0]===key);
  if(!entry) return '';
  const [, ,plans,focus]=entry;
  if(!plans.every(([id])=>offers.valid.has(id)))return '';
  return plans.map(plan=>card(plan,plan[0]===focus,offers)).join('');
}
