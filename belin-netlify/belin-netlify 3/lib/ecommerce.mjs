import {parseHTML} from 'linkedom';
import {header,footer} from './chrome.mjs';
import {escapeHTML as esc} from '../public/assets/storefront.mjs';
import {shopName,shopPath,shopRates,estimate,modes,rub} from '../public/assets/shop-estimate.mjs';

export const ecommerceMeta=[shopPath,'Разработка интернет-магазина на WordPress и WooCommerce | BELIN',
  'Создание интернет-магазина под ключ в BELIN. Рассчитайте стоимость разработки и наполнения каталога, посмотрите работу фильтров и карточек на примере «Инжекса».'];
const image='/assets/belin-cart-1200.webp';
const example=[
 ['Каталог','Сначала выбираем тип оборудования. В разделе отопления отдельно показаны радиаторы, арматура и комплектующие.','cat','В каталоге «Инжекса» радиаторы сгруппированы по материалу.'],
 ['Список товаров','У похожих радиаторов одной серии разное число секций. Артикулы и цены стоят друг под другом, количество можно поменять прямо в списке.','list','Список радиаторов с артикулами и выбором количества.'],
 ['Карточка товара','Открываем модель на десять секций. Сверяем код товара и цену, указываем количество и добавляем радиатор в корзину.','detail','Страница модели STI Classic с характеристиками и кнопкой «В корзину».']
];
const steps=[
 ['Разбираем ассортимент','Вы показываете несколько разных товаров и объясняете, как принимаете заказ. Согласуем разделы, фильтры, способы оплаты и получения. Отдельно отмечаем всё, что требует интеграции.'],
 ['Проверяем путь покупателя','На примере ваших товаров собираем прототип. Пробуем найти конкретный артикул и выбрать товар по параметрам. Проверяем, какие данные действительно нужны для заказа.'],
 ['Собираем магазин','На WordPress и WooCommerce настраиваем каталог, корзину и оформление. Подключаем согласованные способы оплаты и доставки, заполняем тестовые карточки.'],
 ['Проводим контрольный заказ','Проверяем покупку с телефона и компьютера. Сверяем сумму, адрес и состав заказа в кабинете. Показываем, как обновлять цены и остатки, менять статус заказа.']
];
const questions=[
 ['Что подготовить для оценки?','Пришлите ссылку на текущий сайт или опишите ассортимент. Подойдут примеры двух-трёх товаров без данных покупателей. Укажите, где хранятся цены и остатки, как вы принимаете оплату и куда доставляете заказы.'],
 ['Можно перенести товары со старого сайта?','Да. Сначала проверим несколько строк выгрузки. Если у товара есть размеры и цвета, важно сохранить артикул, цену и фото каждого варианта. Отдельно сопоставим прежние адреса страниц с новыми для перенаправлений.'],
 ['Как быть, если заказ начинается со сметы?','Для товаров с известной ценой оставим обычную корзину. Для сложной поставки можно добавить запрос расчёта по списку покупателя. Такой сценарий мы разбираем в <a href="/cases/inzheks">кейсе «Инжекса»</a>.'],
 ['От чего зависят сроки запуска?','От готовности каталога, числа вариантов товара и внешних подключений. Чтобы составить график, сначала проверяем образец данных и выясняем, есть ли доступ к тестовой оплате и службе доставки.'],
 ['Что придётся оплачивать после запуска?','Заложите продление домена, хостинг и лицензии платных модулей, если они понадобятся. Отдельно проверьте тарифы платёжного сервиса и перевозчика. Калькулятор учитывает только работу студии.']
];

// Mirror the registered form fields and current consent text. The homepage
// remains the only definition for Netlify form detection.
function enquiry(home){
  const form=parseHTML(home).document.querySelector('#lead-form');
  if(!form?.querySelector('[name="form-name"][value="belin-enquiry"]')||!form.querySelector('[name=consent][required]'))throw Error('Missing enquiry form');
  for(const name of ['data-netlify','netlify-honeypot','name'])form.removeAttribute(name);
  form.querySelector('h3').textContent='Коротко о магазине';
  const field=form.querySelector('select[name=service]').closest('label');
  field.outerHTML=`<input type="hidden" name="service" value="${esc(shopName)}">`;
  form.querySelector('textarea').setAttribute('placeholder','Что продаёте, сколько товаров и где храните цены?');
  form.querySelector('textarea').closest('label').insertAdjacentHTML('afterend',
    '<label id="shop-attachment" hidden><input type="checkbox" id="attach-estimate"><span>Приложить расчёт к заявке<small id="estimate-copy"></small></span></label>');
  form.querySelector('#enquiry-email').href='mailto:belin@belin.su?subject='+encodeURIComponent(shopName);
  return form.outerHTML;
}
export function ecommerce(services,home){
  const rates=shopRates(services);
  const initial=estimate(rates,'basic',100);
  const options=modes.map(({name,id})=>`<option value="${id}">${name}${rates.fees[id]?' · '+rub(rates.fees[id])+'/шт.':''}</option>`).join('');
  return `<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.svg"><meta property="og:image" content="https://belin.su${image}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://belin.su${image}">
</head><body class="shop">
<a class="skip" href="#content">К содержанию</a>
${header.replace('href="/#contacts"','href="#contacts"').replace('href="/services"','aria-current="location" href="/services"')}
<main class="wrap" id="content">
<nav class="shop-crumb" aria-label="Хлебные крошки"><a href="/">Главная</a><a href="/services">Услуги</a><span aria-current="page">Интернет-магазины</span></nav>
<section class="shop-lead" aria-labelledby="shop-title">
 <div><h1 id="shop-title">Интернет-магазин <br>на WordPress</h1>
 <p>Разработаем магазин на WooCommerce под ключ. Покупатель сможет найти товар по артикулу или параметрам, выбрать доставку и оформить заказ с телефона.</p>
 <strong data-base>${initial.price}</strong>
 <div class="shop-actions"><a class="cut" href="#estimate">Рассчитать стоимость <span aria-hidden="true">↓</span></a><a class="stroke" href="#project">Смотреть пример <span aria-hidden="true">↓</span></a></div></div>
 <img width="1200" height="1200" fetchpriority="high" src="${image}" srcset="/assets/belin-cart-640.webp 640w, ${image} 1200w" sizes="(max-width:680px) 65vw, (max-width:1800px) 39vw, 700px" alt="">
</section>
<section class="shop-case" id="project">
 <div><p class="label">Пример разработки</p><h2>Инжекс</h2>
 <p class="shop-body">В каталоге инженерного оборудования 229 категорий и подкатегорий. Показываем, как выбрать радиатор и не перепутать похожие модели.</p>
 <div class="case-choices" role="group" aria-label="Экраны Инжекса" hidden>${example.map(([name],i)=>`<button type="button" aria-pressed="${i===0}" aria-controls="shot-${i}"><span>0${i+1}</span>${name}</button>`).join('')}</div>
 <a href="/cases/inzheks" class="stroke">Кейс «Инжекс» ↗</a></div>
 <div class="shop-shots" aria-live="polite">${example.map(([name,note,asset,alt],i)=>`<figure id="shot-${i}"${i?' hidden':''}>
   <a href="/assets/cases/inzheks-${asset}.webp" aria-label="Увеличить экран «${name}»" target="_blank" rel="noopener">
     <img src="/assets/cases/inzheks-${asset}.webp" width="${i===1?1008:1440}" height="${i===1?680:900}" loading="lazy" alt="${alt}"><span aria-hidden="true">↗</span></a>
   <figcaption>${note}</figcaption></figure>`).join('')}</div>
</section>
<section id="budget" class="shop-budget" aria-labelledby="budget-label">
 <div class="shop-notes"><p class="label">Стоимость разработки</p><h2 id="budget-label">Сколько стоит <br>ваш магазин</h2>
 <h3>Запуск</h3><p>Категории и фильтры, шаблон карточки товара, корзина, оформление заказа, настройка оплаты и доставки.</p>
 <h3>Наполнение</h3><p>Укажите только те карточки, которые студия заполнит за отдельную плату. Если данные уже есть в таблице, можно оценить импорт.</p>
 <h3>Что оценим отдельно</h3><p>Обмен остатками с учётной системой, перенос каталога, нестандартные интеграции и платные модули. В расчёт также не входят домен и хостинг.</p></div>
 <div class="shop-calc" id="estimate" data-rates="${esc(JSON.stringify(rates))}">
  <h3 id="calc-heading">Пример расчёта</h3>
  <div id="shop-choices" hidden>
   <label for="fill-mode">Как наполнить каталог?</label>
   <select id="fill-mode">${options}</select>
   <p id="fill-help">${modes[0].help}</p>
   <div id="card-row"><label for="card-count">Сколько карточек оплачивается отдельно?</label>
    <div class="stepper"><button type="button" data-step="-1" aria-label="Уменьшить количество">−</button><input id="card-count" type="number" step="1" inputmode="numeric" min="0" max="10000" value="100" required aria-describedby="count-alert"><button type="button" data-step="1" aria-label="Увеличить количество">+</button></div>
    <p id="count-alert" role="alert"></p></div>
  </div>
  <dl><div><dt>Разработка</dt><dd data-base>${initial.price}</dd></div><div><dt id="item-label">${initial.caption}</dt><dd id="item-cost">${initial.amount}</dd></div></dl>
  <div class="shop-total">Ориентир на запуск<output id="shop-total" for="fill-mode card-count" aria-live="polite">${initial.total}</output></div>
  <p id="shop-limit">Точную смету согласуем после разбора каталога.</p>
  <a class="cut" href="#contacts" id="discuss-estimate">Обсудить проект <span aria-hidden="true">↓</span></a>
 </div>
</section>
<section class="shop-steps"><h2>Как запустим магазин</h2>
 <ol>${steps.map(([name,detail],i)=>`<li><span>0${i+1}</span><h3>${name}</h3><p>${detail}</p></li>`).join('')}</ol>
</section>
<section class="shop-faq"><h2>Частые вопросы</h2><div class="questions">
${questions.map(([q,a])=>`<details><summary>${q}<i aria-hidden="true"></i></summary><p>${a}</p></details>`).join('')}
</div></section>
<section class="shop-links"><h2>Перед запуском</h2>
<div class="shop-reading">
<a href="/blog/stoimost-saita?plan=shop#interactive"><img src="/assets/journal/budget-720.webp" alt="" loading="lazy"><div><small>BELIN Journal</small>Сколько стоит сайт в первый год ↗</div></a>
<a href="/blog/vybor-platformy"><img src="/assets/journal/platform-720.webp" alt="" loading="lazy"><div><small>BELIN Journal</small>Как выбрать платформу для сайта ↗</div></a></div>
<div class="shop-extra"><a href="/templates?q=РОСА#template-catalog">Шаблон цветочного магазина РОСА ↗</a><a href="/services?q=SEO+интернет-магазина#catalog">SEO интернет-магазина ↗</a><a href="/services?q=Внедрение+CRM#catalog">Внедрение CRM ↗</a></div>
</section>
<section class="brief part" id="contacts">
<div><p class="label">Обратная связь</p><h2>Обсудим <br>магазин?</h2>
<a href="mailto:belin@belin.su">belin@belin.su</a><a href="tel:+79000758850">+7 900 075-88-50</a></div>
${enquiry(home)}</section></main>
${footer}
<script src="/assets/public-data.js" defer></script><script src="/site-shell.js" defer></script>
<script src="/assets/lead-form.js" defer></script><script type="module" src="/assets/ecommerce.js"></script>
</body></html>`;
}
