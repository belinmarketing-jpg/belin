import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/kontur/';
export const defaults={
 company:'Контур',city:'Челябинск',first:'Каркасные дома',second:'для жизни за городом',
 lead:'Сравните тёплый контур и дом с отделкой на одной площади. Террасу и доставку посчитаем отдельно.',
 note:'Перед договором уточняем подъезд к участку, особенности грунта и точки подключения. Фундамент и внешние сети считаем отдельно.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#f6f4ec',sky:'#e2e7db',ink:'#182f27',accent:'#994122',
 rate:42000,finish:19000,deck:23000,travel:160,
 shell:'Каркас, утепление, кровля, фасад, окна и входная дверь. Внутренние поверхности остаются без отделки.',
 interior:'К тёплому контуру добавляем внутреннюю обшивку, чистовой пол, двери, разводку электрики и воды внутри дома.',
 seoTitle:'Контур — строительство каркасных домов',
 seoDescription:'Сравните стоимость каркасного дома с отделкой и без неё. Рассчитайте террасу и доставку материалов на участок.'
};
const limits={shell:350,interior:350,company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['rate','Тёплый контур, ₽/м²',1,500000],['finish','Доплата за отделку, ₽/м²',1,500000],['deck','Терраса, ₽/м²',1,300000],['travel','Доставка за км в одну сторону, ₽',0,10000]];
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
  if(page==='home')return group('Компания',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Ограничения сметы','note','textarea'));
  if(page==='services')return group('Комплектации',field('Тёплый контур','shell','textarea')+field('С отделкой','interior','textarea')+numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Фото дома, HTTPS','cover','url','Формат 3 к 2. Оставьте поле пустым для исходной иллюстрации.')+
    field('Фон расчёта','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Компания',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^kontur-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--sky:${d.sky};--accent:${d.accent}">
<header><strong><svg width="35" height="28" viewBox="0 0 35 28" aria-hidden="true"><path d="M1 27V12L16 2l16 10v15H9V14l11-8" fill="none" stroke="currentColor" stroke-width="2"/></svg>${esc(d.company)}</strong><a href="#options">Комплектации</a><a href="#faq">Вопросы</a><a href="#calc">Рассчитать дом</a></header>
<main><section class="hero"><img src="${esc(d.cover||root+'house.webp')}" alt="Каркасный дом с террасой" fetchpriority="high"><div><small>${esc(d.city)} ${sample?' / Демо · пример цен и визуализация':''}</small><h1>${esc(d.first)}<br><i>${esc(d.second)}</i></h1><p>${esc(d.lead)}</p><a class="btn" href="#calc">Сравнить стоимость</a></div></section>
<section id="options"><small>01 / Состав работ</small><h2>До какой стадии строим?</h2>
<div class="pair"><article><h3>Тёплый контур</h3><p>${esc(d.shell)}</p><b>${d.rate.toLocaleString('ru')} ₽/м²</b></article>
<article><h3>С отделкой</h3><p>${esc(d.interior)}</p><b>${(d.rate+d.finish).toLocaleString('ru')} ₽/м²</b></article></div></section>
<section id="calc"><small>02 / Предварительная смета</small><h2>Посчитайте оба варианта</h2>
<div class="pair"><div><p>Площадь дома укажите без террасы. Для доставки нужен путь от города до участка в одну сторону.</p>
<form data-rate="${d.rate}" data-finish="${d.finish}" data-deck="${d.deck}" data-travel="${d.travel}">
${[['area','Дом, м²',40,250,90],['deck','Открытая терраса, м²',0,80,12],['km','Доставка, км',0,400,30]].map(([key,title,min,max,val])=>`<label>${title}<span>от ${min} до ${max}</span><input id="${key}" type="number" min="${min}" max="${max}" step="1" value="${val}" required></label>`).join('')}</form>
<p>Терраса с настилом — ${d.deck.toLocaleString('ru')} ₽/м². Доставка материалов — ${d.travel} ₽/км.</p></div>
<article><div id="result" aria-live="polite"></div><button id="save">Скачать сравнение</button></article></div>
<p>${esc(d.note)}</p></section>
<section id="faq"><small>03 / Перед встречей</small><h2>Что ещё учесть</h2>
<details open><summary>Как сравнить предложения строителей?</summary><p>Сверьте площадь без террасы, состав стен, покрытие кровли, окна и отделку. В расчёте выше терраса и доставка входят в оба итога. Мебель и техника в смету не включены.</p></details>
<details><summary>Что подготовить для точного расчёта?</summary><p>План дома с размерами, расположение участка и фотографии подъезда. Отметьте, какие работы хотите выполнить самостоятельно. Перед началом работ согласуем спецификацию материалов и этапы.</p></details>
<details><summary>Как обсудить смету?</summary><p>Скачайте файл с обоими вариантами. Передайте его вместе с планом дома при обращении. Сайт ничего не отправляет автоматически.</p></details></section></main>
<footer>${sample?'Демонстрационный сайт · заявки не принимаются':`${esc(d.address)} <a href="tel:${esc(d.phone.replace(/[^+0-9]/g,''))}">${esc(d.phone)}</a> <a href="mailto:${esc(d.email)}">${esc(d.email)}</a> <a href="/s/${slug}/privacy">Политика обработки данных</a>`}</footer></body></html>`;
}
