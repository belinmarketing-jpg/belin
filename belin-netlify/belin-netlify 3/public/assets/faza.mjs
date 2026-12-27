import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/faza/';
export const defaults={
 company:'Фаза',city:'Челябинск',first:'Электрика',second:'по комнатам',
 lead:'Меняем розетки и выключатели, подключаем светильники в квартирах. Посчитайте работы для каждой комнаты до вызова мастера.',
 note:'Расчёт для готовой проводки и посадочных мест. Стоимость материалов, прокладки кабеля и подготовки стен согласуем отдельно.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#181919',sky:'#272828',ink:'#fafaf5',accent:'#ffda28',
 socket:450,switcher:400,light:850,minimum:1500,
 seoTitle:'Фаза — замена розеток и монтаж светильников в квартире',
 seoDescription:'Посчитайте стоимость работы электрика по комнатам. Выберите количество розеток, выключателей и светильников и сохраните смету.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['socket','Розетка, ₽',1,100000],['switcher','Выключатель, ₽',1,100000],['light','Светильник, ₽',1,100000],['minimum','Минимальный заказ, ₽',0,500000]];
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
  if(page==='home')return group('Мастерская',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия заказа','note','textarea'));
  if(page==='services')return group('Тарифы',numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Обложка, HTTPS','cover','url','Формат 4 к 5. Оставьте поле пустым для исходной иллюстрации.')+
    field('Фон расчёта','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Мастерская',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^faza-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const rub=n=>n.toLocaleString('ru-RU')+' ₽';
  const rooms=['Кухня','Гостиная','Спальня','Детская','Коридор','Другая'];
  const jobs=[['Розетки',d.socket,'Замена механизма и рамки в готовой коробке. Двойной блок с двумя механизмами считается за две единицы.'],['Выключатели',d.switcher,'Снимем старый выключатель и установим новый на его место. Ставка за механизм независимо от числа клавиш.'],['Светильники',d.light,'Подключим собранный светильник к существующему выводу. Сложную сборку и усиление основания обсудим по фото.']];
  const arrow='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M12 2v19m-9-9 9 9 9-9" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--shade:${d.sky};--hot:${d.accent}">
<header><b><svg width="39" height="34" viewBox="0 0 39 34" aria-hidden="true"><path fill="currentColor" d="M11 0h10L10 34H0zm17 0h11L28 34H17z"/></svg>${esc(d.company)}</b>
<span>${esc(d.city)}</span><nav><a href="#jobs">Работы</a><a href="#faq">Вопросы</a><a href="#plan">Смета ${arrow}</a></nav></header>
<main><section class="hero"><div><small>${sample?'Демо / данные условные':'Электромонтаж / '+esc(d.city)}</small>
<h1>${esc(d.first)}<br><em>${esc(d.second)}</em></h1><p>${esc(d.lead)}</p>
<a class="cta" href="#plan">Рассчитать стоимость ${arrow}</a></div>
<figure><img width="960" height="1200" fetchpriority="high" src="${esc(d.cover||root+'cable-1200.webp')}" ${d.cover?'':'srcset="'+root+'cable-640.webp 640w, '+root+'cable-1200.webp 1200w" sizes="(max-width:760px) 94vw, 44vw"'} alt="Электромонтаж · ${esc(d.company)}"></figure></section>
<section id="jobs">${jobs.map(([name,price,desc],i)=>`<article><small>0${i+1} / ${rub(price)} за шт.</small><h2>${name}</h2><p>${desc}</p></article>`).join('')}</section>
<section id="plan" data-min="${d.minimum}"><div><small>Калькулятор</small><h2>Что установить?</h2><p>Заполните одну комнату и переключитесь на другую. Общая сумма учитывает все помещения.</p>
<div id="rooms">${rooms.map((r,i)=>`<button aria-pressed="${i===0}">${r}</button>`).join('')}</div>
${jobs.map(([name,price],i)=>`<div class="job" data-price="${price}"><label for="q${i}">${name}<span>${rub(price)} / шт.</span></label><button aria-label="Уменьшить — ${name}">−</button><input id="q${i}" type="number" inputmode="numeric" value="0" min="0" max="99" required><button aria-label="Увеличить — ${name}">+</button></div>`).join('')}</div>
<aside><small>Смета / работы</small><div id="result" aria-live="polite"></div><button id="save" class="cta" disabled>Скачать смету ${arrow}</button><p>Минимальный заказ на всю квартиру — ${rub(d.minimum)}. ${esc(d.note)}</p></aside></section>
<section id="faq"><h2>До выезда</h2><div>
<details open><summary>Как уточнить стоимость?</summary><p>Сохраните смету и подготовьте фотографии мест установки и новых приборов. Мастер уточнит объём работ и согласует итоговую сумму до выезда.</p></details>
<details><summary>Кто покупает материалы?</summary><p>Можно привезти свои механизмы и светильники или согласовать с мастером список для закупки. Цены в калькуляторе относятся только к работе.</p></details>
<details><summary>Как посчитать две спальни?</summary><p>Заполните первую в разделе «Спальня», а вторую — в разделе «Другая». Для одинаковых помещений можно указать суммарное количество приборов.</p></details></div></section></main>
<footer>${sample?'Демонстрация · вызов мастера отключён':'<strong>'+esc(d.address)+'</strong><a href="mailto:'+esc(d.email)+'">'+esc(d.email)+'</a><a href="tel:'+esc(d.phone.replace(/[^+0-9]/g,''))+'">'+esc(d.phone)+'</a><a href="/s/'+slug+'/privacy">Политика обработки данных</a>'}<a href="#">Наверх</a></footer></body></html>`;
}
