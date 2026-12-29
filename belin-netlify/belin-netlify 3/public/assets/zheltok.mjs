import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/zheltok/';
export const defaults={
 company:'Желток',city:'Челябинск',first:'Завтраки',second:'весь день',
 lead:'Хрустящие тосты, горячие сырники и кофе. Выберите блюда для всей компании и посмотрите, сколько выйдет с каждого.',
 note:'Ежедневно с 8 до 18 часов. Завтраки готовим до 17:30. Стол можно выбрать на месте.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#fff6e2',sky:'#ffce39',ink:'#541c2b',accent:'#982d27',
 item1:'Яйца на тосте',desc1:'Глазунья из двух яиц на пшеничном хлебе с томатами черри и луком · 260 г',price1:390,
 item2:'Сырники',desc2:'Творог, сметана и вишнёвое варенье · 210 г',price2:340,
 item3:'Овсяная каша',desc3:'На молоке с печёным яблоком и корицей · 280 г',price3:250,
 item4:'Круассан',desc4:'Слоёное тесто на сливочном масле · 80 г',price4:190,
 item5:'Капучино',desc5:'Двойной эспрессо и молоко · 250 мл',price5:220,
 item6:'Апельсиновый фреш',desc6:'Свежевыжатый сок без льда · 200 мл',price6:290,
 guests:12,
 seoTitle:'Желток — кафе с завтраками весь день',
 seoDescription:'Посмотрите меню завтраков и напитков, соберите завтрак на компанию и разделите сумму поровну между гостями.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const slots=[1,2,3,4,5,6];
for(const n of slots){limits['item'+n]=60;limits['desc'+n]=200}
const numbers=[['guests','Максимум гостей для расчёта',1,30],...slots.map(n=>['price'+n,'Цена позиции '+n,1,100000])];
export function normalizeContent(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Проверьте настройки');
  const data={...defaults};
  for(const [key,max] of Object.entries(limits)){
    if(!Object.hasOwn(input,key))continue;
    if(typeof input[key]!=='string'||input[key].length>max)throw Error('В поле '+key+' допустимо до '+max+' знаков');
    data[key]=input[key].trim();
  }
  for(const [key,title,lo,hi] of numbers){
    if(!Object.hasOwn(input,key))continue;
    const value=input[key];
    if(!Number.isSafeInteger(value)||value<lo||value>hi)throw Error(`${title} — целое число от ${lo} до ${hi}`);
    data[key]=value;
  }
  for(const key of ['sky','paper','ink','accent']){
    if(!Object.hasOwn(input,key))continue;
    if(typeof input[key]!=='string'||!/^#[a-f\d]{6}$/i.test(input[key]))throw Error('Выберите цвет из палитры');
    data[key]=input[key];
  }
  if(Object.hasOwn(input,'cover')&&input.cover!==''){
    try{
      if(typeof input.cover!=='string'||input.cover.length>2048||/[\s\\]/.test(input.cover))throw Error();
      const url=new URL(input.cover);
      if(url.protocol!=='https:'||url.password||url.username)throw Error();
      data.cover=url.href;
    }catch{throw Error('Укажите прямую ссылку HTTPS на обложку')}
  }
  return data;
}

export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику');
  if(!/^[a-zа-яё\d._+-]+@[a-zа-яё\d.-]+\.[a-zа-яё\d.-]+$/i.test(d.email)||!/^\+?[\d ()-]+$/.test(d.phone)||!/^\d{10,15}$/.test(d.phone.replace(/\D/g,''))||!d.address)throw Error('Укажите телефон, электронную почту и адрес');
  if(Object.keys(limits).some(k=>!d[k]))throw Error('Заполните названия, описания и настройки поиска');
  return d;
}

export function editorFields(page,field){
  const group=(title,body)=>`<div class="group"><h2>${esc(title)}</h2>${body}</div>`;
  if(page==='home')return group('Кафе',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Часы работы и условия','note','textarea'));
  if(page==='services')return group('Расчёт',field('Максимум гостей','guests','number'))+slots.map(n=>group('Позиция '+n,field('Название','item'+n)+field('Состав и порция','desc'+n,'textarea')+field('Цена, ₽','price'+n,'number'))).join('');
  if(page==='design')return group('Обложка и палитра',field('Фото завтрака, HTTPS','cover','url','Формат 3 к 2. Оставьте поле пустым для исходной иллюстрации.')+
    field('Фон обложки','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Кафе',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Гости могут скачать список блюд. Заказы с сайта не отправляются.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^zheltok-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const sun='<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="13" fill="currentColor"/>'+Array.from({length:14},(_,i)=>'<path d="M24 1v6" stroke="currentColor" stroke-width="3" transform="rotate('+360*i/14+' 24 24)"/>').join('')+'<path d="M18 25q6 10 12 0M20 19v4m8-4v4" stroke="var(--sky)" fill="none" stroke-width="2"/></svg>';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--sun:${d.sky};--sky:${d.sky};--red:${d.accent}">
<header><a href="#menu">Меню</a><b>${sun}${esc(d.company)}</b><a href="#visit">Как попасть</a></header>
<main><section class="hero"><small>${sample?'Демо · данные условные':'Кафе · '+esc(d.city)}</small>
<h1>${esc(d.first)} <i>${esc(d.second)}</i></h1>
<div class="table"><div><p>${esc(d.lead)}</p><a class="cta" href="#menu">Собрать завтрак</a></div>
<figure><img width="1500" height="1000" fetchpriority="high" src="${esc(d.cover||root+'brunch-1500.webp')}" ${d.cover?'':'srcset="'+root+'brunch-720.webp 720w, '+root+'brunch-1500.webp 1500w" sizes="(max-width:760px) 95vw, 52vw"'} alt="Завтрак в кафе ${esc(d.company)}"></figure>
<div><strong>${esc(d.city)}</strong><p>${esc(d.note)}</p></div></div></section>
<section id="menu"><div><h2>Меню</h2><p>Добавьте блюда и напитки. Для каждой позиции можно выбрать до 20 порций.</p>
${slots.map(n=>`<article data-price="${d['price'+n]}"><div><h3>${esc(d['item'+n])}</h3><p>${esc(d['desc'+n])}</p></div><div class="price">${d['price'+n].toLocaleString('ru-RU')} ₽</div>
<div class="qty"><button type="button" disabled aria-label="Убрать порцию · ${esc(d['item'+n])}">−</button><output>0</output><button type="button" aria-label="Добавить порцию · ${esc(d['item'+n])}">+</button></div></article>`).join('')}</div>
<aside><h2>Ваш стол</h2><label>Гостей<input type="number" inputmode="numeric" id="guests" min="1" max="${d.guests}" value="1" required></label>
<div id="result" aria-live="polite"></div><button id="save" class="cta" disabled>Скачать список</button>
<button id="clear" disabled>Очистить стол</button><p>Список остаётся у вас. Покажите его официанту в кафе. На кухню ничего не отправляется.</p></aside></section>
<section id="visit"><h2>В гости</h2><p>${esc(d.note)}</p>
${sample?'<p>'+esc(d.city)+' · Демонстрация без бронирования и оплаты</p>':'<p>'+esc(d.address)+'</p><a href="tel:'+esc(d.phone.replace(/[^+0-9]/g,''))+'">'+esc(d.phone)+'</a> · <a href="mailto:'+esc(d.email)+'">'+esc(d.email)+'</a>'}
<details><summary>Как делится счёт?</summary><p>Итог делится поровну до копейки. Если сумма не делится без остатка, вы увидите, сколько гостей добавят по одной копейке.</p></details>
<details><summary>Как уточнить состав блюда?</summary><p>В меню указаны основные ингредиенты. Полный состав и возможную замену продуктов уточните у официанта перед заказом.</p></details>
<details><summary>Можно ли забронировать стол здесь?</summary><p>На сайте можно собрать список блюд и оценить расходы. Для большой компании уточните наличие мест в кафе заранее.</p></details></section></main>
<footer><b>${sun}${esc(d.company)}</b>${sample?'':'<a href="/s/'+slug+'/privacy">Политика обработки данных</a>'}<a href="#">Наверх</a></footer></body></html>`;
}
