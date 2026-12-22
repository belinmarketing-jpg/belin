import {mkdir,writeFile} from 'node:fs/promises';
import {products} from '../public/templates/rosa/demo/products.js';
import {escapeHTML as esc} from '../public/assets/storefront.mjs';

const root=new URL('../public/templates/rosa/demo/',import.meta.url);
const items=Object.values(products);
const categories={
  signature:'Авторские букеты',mono:'Монобукеты',stems:'Цветы поштучно',arrangements:'Композиции',
  plants:'Растения',gifts:'Подарки',weddings:'Свадебная флористика'
};
const mark=`<svg aria-hidden="true" viewBox="0 0 64 64" fill="currentColor">${Array.from({length:8},(_,i)=>`<ellipse cx="32" cy="17" rx="8.3" ry="16.5" transform="rotate(${i*45} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="6.3" fill="var(--pink)"/></svg>`;
const arrow='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12h20m-7-7 7 7-7 7"/></svg>';
const bag='<svg aria-hidden="true" width="23" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4.5 7h15L21 22H3L4.5 7ZM8 10V6a4 4 0 0 1 8 0v4"/></svg>';
const price=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const amount=p=>`<b>${price(p.price)}</b>${p.old?` <del>${price(p.old)}</del>`:''}`;
const faqs=[
  ['Когда привезут заказ?','В демо доступны примерные интервалы доставки. В рабочем магазине окна задаёт флорист.'],
  ['Можно добавить открытку?','Да, в корзине можно написать своё пожелание и посмотреть, как оно будет выглядеть на открытке.'],
  ['Можно забрать букет самостоятельно?','Да. Выберите самовывоз в корзине, тогда поле адреса скроется.'],
  ['Что если нужного цветка нет?','Флорист согласует замену в похожей гамме перед сборкой.']
].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
const reviews=`<div class="review-grid"><blockquote>«Букет получился воздушным, с красивыми длинными стеблями».<footer>Аня · Розовое утро</footer></blockquote><blockquote>«Удобно, что можно оставить текст открытки при заказе».<footer>Миша · После дождя</footer></blockquote><blockquote>«Выбрали спокойную гамму для церемонии, всё подошло к оформлению».<footer>Вера · Свадебная флористика</footer></blockquote></div>`;
const intro=(k,h)=>`<p class="eyebrow">${k}</p><h1>${esc(h)}</h1>`;
const textField=(label,name)=>`<label>${label}<input required maxlength="100" name="${name}" pattern=".*\\S.*"></label>`;
const demo='<p class="note">Демо · используйте вымышленные контакты. Данные не отправляются, оплата отключена.</p>';

export async function buildRosa(){
 const pages=new Map();
 function page(path,title,contents){
   const back='../'.repeat(path.split('/').filter(Boolean).length)||'./';
   const nav=['catalog','offers','delivery','contacts'].map((u,i)=>`<a href="${back}${u}/">${['Каталог','Акции','Доставка','Контакты'][i]}</a>`);
   const cats=Object.entries(categories).map(([id,name])=>`<a ${path==='catalog/'+id+'/'?'aria-current="page" ':''}href="${back}catalog/${id}/">${name}</a>`).join('');
   const logo=`<a class="logo" href="${back}" aria-label="Роса — главная">${mark}Роса</a>`;
   pages.set(path,`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#fffaf5">
<title>${esc(title)} · РОСА</title><link rel="icon" href="${back}mark.svg">
<link rel="preload" href="/assets/fonts/cormorant/normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${back}style.css">
<script type="module" src="${back}shop.js"></script>
</head><body data-root="${back}">
<header class="wrap top">
  <button id="menu" aria-label="Меню" aria-expanded="false" aria-controls="nav"><span></span><span></span></button>
  <nav id="nav" aria-label="Магазин">${nav.join('')}<div>${cats}</div></nav>
  ${logo}
  <div class="links"><a class="help" href="${back}#pick">Подбор букета</a><a class="basket" href="${back}cart/">${bag}<span>Корзина</span><b id="count">0</b></a></div>
</header>
${path.startsWith('catalog/')||path.startsWith('product/')||path==='offers/'?`<nav class="wrap category-nav" aria-label="Категории товаров"><a href="${back}catalog/">Все</a>${cats}</nav>`:''}
<main>${contents}</main>
<footer class="foot"><div class="wrap foot-inner">${logo}<nav aria-label="В подвале">${nav.join('')}<a href="${back}reviews/">Отзывы</a><a href="${back}faq/">Вопросы</a><a href="${back}privacy/">О данных</a></nav><p>Демонстрационный магазин · <a href="/templates?q=РОСА#template-catalog">BELIN template ↗</a></p></div></footer>
<div id="notice" role="status"></div>
</body></html>\n`);
 }
 function grid(list,back='',sortable=false){
   return `<div class="products"${sortable?' id="catalog-products"':''}>${list.map(p=>`
  <article class="product">
    <a class="product-image" href="${back}product/${p.id}/"><img src="${back}media/${p.image}.webp" alt="${esc(p.name)}" loading="lazy">${p.old?`<span class="tag">−${Math.round((1-p.price/p.old)*100)}%</span>`:''}</a>
    <div class="product-title"><h3><a href="${back}product/${p.id}/">${esc(p.name)}</a></h3><p>${amount(p)}</p></div>
    <button class="button secondary" data-add="${p.id}" aria-label="В корзину · ${esc(p.name)}">В корзину ${bag}</button>
  </article>`).join('')}</div>`;
 }
 const pick=`<section id="pick"><div class="wrap section duo">
  <div class="matcher"><p class="eyebrow">Цветочный тест</p><h2>Какой букет <em>подарить?</em></h2>
  <fieldset><legend>Какое настроение передать?</legend>
  <div class="tones"><button data-tone="soft" aria-pressed="true">Нежность</button><button data-tone="joy" aria-pressed="false">Радость</button><button data-tone="bold" aria-pressed="false">Восхищение</button></div></fieldset>
  <label for="budget">Бюджет на цветы <b id="limit">5 000 ₽</b></label><input id="budget" type="range" min="1500" max="6500" step="100" value="5000">
  <div class="ends"><span>1 500 ₽</span><span>6 500 ₽</span></div>
  <p class="note">Доставка по городу оплачивается отдельно. Если готовый букет выходит за рамки бюджета, предложим тюльпаны поштучно.</p>
  </div>
  <div class="match"><a id="match-open" href="product/morning/"><img src="media/pink.webp" width="600" height="600" alt="Розовое утро" loading="lazy"></a>
    <div class="match-info" aria-live="polite"><div><a id="match-title" href="product/morning/">Розовое утро</a><p id="match-price">3 290 ₽</p></div><button id="match-add" class="button" data-add="morning">В корзину ${bag}</button></div>
    <button id="another" type="button">Показать другой вариант ${arrow}</button></div>
 </div></section>`;
 page('','Цветы для близких',`
 <section class="hero">
   <picture><source media="(max-width:700px)" srcset="media/peonies-s.webp"><img src="media/peonies.webp" width="1672" height="941" alt="Букет пионов и ранункулюсов с красной атласной лентой" fetchpriority="high"></picture>
   <div class="wrap hero-copy"><p class="eyebrow">Цветочная студия</p>
   <h1>Цветы<br><em>для своих</em></h1>
   <p class="lede">Собираем букеты для важных слов, маленьких праздников и просто так.</p>
   <a class="button" href="catalog/">Выбрать букет ${arrow}</a></div>
 </section>
 <div class="wrap strip"><span>Авторские букеты</span>${mark}<span>Доставка по городу</span>${mark}<span>Открытка к заказу</span>${mark}<span>Самовывоз из студии</span></div>
 <section class="wrap section collection"><div class="section-head"><h2>В витрине <em>сегодня</em></h2><a href="catalog/">Все цветы ${arrow}</a></div>
 ${grid(['after-rain','morning','garden','silk'].map(id=>products[id]))}
 <nav class="categories" aria-label="Выбрать категорию">${Object.entries(categories).map(([id,title])=>`<a href="catalog/${id}/">${title}</a>`).join('')}</nav></section>
 ${pick}
 <section class="wrap section"><div class="section-head"><h2>Особые <em>цены</em></h2><a href="offers/">Все акции ${arrow}</a></div>
 ${grid(['soft','gift-box','silk','garden'].map(id=>products[id]))}</section>
 <section class="banner"><div class="wrap"><h2>Особый повод?</h2><a class="button" href="contacts/">Написать флористу ${arrow}</a></div></section>
 <section class="wrap section duo"><div><h2>Перед заказом</h2><a class="under" href="delivery/">Доставка и оплата</a><a class="under" href="faq/">Все ответы</a></div><div>${faqs}</div></section>`);
 function listing(path,title,list,back){
   page(path,title,`<section class="wrap section">${intro(path==='offers/'?'Специальные предложения':'Каталог',title)}
   <div class="catalog-toolbar"><p>Позиций в разделе — ${list.length}</p>${list.length>1?`<label>Сортировка <select id="product-sort"><option value="default">По умолчанию</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option></select></label>`:''}</div>
   ${grid(list,back,true)}</section>`);
 }
 listing('catalog/','Все цветы и подарки',items,'../');
 listing('offers/','Акции',items.filter(p=>p.old),'../');
 for(const [id,title] of Object.entries(categories))listing('catalog/'+id+'/',title,items.filter(p=>p.category===id),'../../');
 for(const p of items)page('product/'+p.id+'/',p.name,`<section class="wrap section">
  <a class="back" href="../../catalog/${p.category}/">← ${categories[p.category]}</a>
  <div class="duo product-page"><div><img src="../../media/${p.image}.webp" alt="${esc(p.name)}" fetchpriority="high"></div>
  <div>${intro(categories[p.category],p.name)}<p class="lede">${esc(p.description)}</p><p class="price">${amount(p)}</p>
  <div class="product-purchase"><label>Количество<input required type="number" id="item-quantity" min="1" max="99" value="1" step="1"></label>
  <button class="button" data-add="${p.id}">В корзину ${bag}</button></div><p id="subtotal" aria-live="polite"></p>
  <details><summary>Доставка и самовывоз</summary><p>Курьер по городу — 390 ₽. Самовывоз из студии бесплатный. <a href="../../delivery/">Условия</a></p></details>
  <details><summary>Открытка к заказу</summary><p>В корзине выберите оформление и напишите несколько слов. Покажем готовую открытку до оформления.</p></details></div></div></section>`);
 page('cart/','Корзина',`<section class="wrap section">${intro('Заказ','Корзина')}
 <div id="empty" hidden><p>Корзина пока пуста</p><a class="button" href="../catalog/">Выбрать цветы ${arrow}</a></div>
 <div class="duo cart-layout" id="checkout" hidden>
   <section aria-label="Товары"><div id="cart-items"></div><div id="bill"><p id="goods"></p><p id="shipping"></p><p class="price" id="total" aria-live="polite"></p></div>
   <a class="under" href="../catalog/">Добавить ещё цветы</a>
   <div class="card-maker"><h2>Ваша открытка</h2>
   <div class="postcard" id="postcard">${mark}<p id="message">Для тебя</p><span>Роса</span></div>
   <div class="tones"><button data-paper="pink" aria-pressed="true">Пион</button><button data-paper="lilac" aria-pressed="false">Сирень</button><button data-paper="milk" aria-pressed="false">Жасмин</button></div>
   <label>Текст открытки<textarea name="note" form="order" maxlength="160" placeholder="Напишите пару тёплых слов" rows="3"></textarea></label>
   <small id="counter">0 из 160 · без текста открытку не добавим</small></div></section>
   <form class="panel" id="order" method="dialog"><h2>Оформление</h2>${demo}${textField('Имя','name')}
   <label>Телефон<input type="tel" name="phone" required maxlength="30" pattern=".*\\S.*"></label>
   <label>Получение<select name="delivery"><option value="courier">Курьер · 390 ₽</option><option value="pickup">Самовывоз · бесплатно</option></select></label>
   <label id="address-wrap">Адрес<input name="address" maxlength="240" required pattern=".*\\S.*"></label>
   <label>Интервал<select name="window"><option>10:00–13:00</option><option>13:00–17:00</option><option>17:00–21:00</option></select></label>
   <button class="button">Проверить заказ ${arrow}</button><output role="status"></output></form>
 </div></section>`);
 page('contacts/','Контакты',`<section class="wrap section duo"><div>${intro('Контакты','Написать флористу')}<p class="lede">Подскажем, какой букет подойдёт для вашего случая. Часы работы в демо — ежедневно с 9 до 21 часа.</p></div>
 <form class="panel" id="contact-form" method="dialog">${demo}${textField('Имя','name')}${textField('Телефон или почта','contact')}<label>Ваш вопрос<textarea required maxlength="1500" name="message" rows="4"></textarea></label><button class="button">Проверить форму ${arrow}</button><output role="status"></output></form></section>`);
 page('delivery/','Доставка и оплата',`<section class="wrap section">${intro('Заказ','Доставка и оплата')}<div class="duo"><article><h2>Курьер</h2><p>Демо-тариф — 390 ₽. В корзине можно выбрать интервал и оставить адрес.</p></article><article><h2>Самовывоз</h2><p>Бесплатно. В рабочей версии адрес студии указывает владелец магазина.</p></article></div><article id="pay"><h2>Оплата</h2><p>Шаблон показывает сумму корзины с доставкой. Для приёма платежей подключается платёжный сервис владельца.</p></article></section>`);
 page('reviews/','Отзывы',`<section class="wrap section">${intro('Примеры для шаблона','Отзывы')}${reviews}</section>`);
 page('faq/','Вопросы и ответы',`<section class="wrap section">${intro('Помощь','Вопросы и ответы')}${faqs}</section>`);
 page('privacy/','Как используются данные',`<section class="wrap section">${intro('Демоверсия','Как используются данные')}<p class="lede">Корзина сохраняется в браузере. Контакты, адрес и текст открытки не отправляются и не сохраняются сайтом. При запуске магазина владелец публикует свою политику обработки данных.</p></section>`);
 for(const [path,html] of pages){
   await mkdir(new URL(path,root),{recursive:true});
   await writeFile(new URL(path+'index.html',root),html);
 }
 await writeFile(new URL('mark.svg',root),mark.replace('aria-hidden="true"','xmlns="http://www.w3.org/2000/svg"').replace('currentColor','#bc1832').replace('var(--pink)','#ffc3d5')+'\n');
}
