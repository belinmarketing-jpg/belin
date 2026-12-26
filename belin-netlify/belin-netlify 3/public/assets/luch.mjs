import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/luch/';
export const defaults={
 company:'Луч',city:'Челябинск',first:'Зал для',second:'съёмки',
 lead:'Снимайте портреты и лукбуки у панорамных окон. В аренду входят бумажный фон, отражатель и гримёрное место.',
 note:'Зал предоставляем с 9 до 22 часов. Сборка света, переодевание и уборка входят в ваше время.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#faf7ef',sky:'#ede8dc',ink:'#211e1a',accent:'#bf3414',
 rate:1800,kit:600,extra:200,included:5,
 seoTitle:'Луч — аренда фотостудии с естественным светом',
 seoDescription:'Выберите время, укажите размер команды и рассчитайте аренду фотостудии с дополнительным светом. Сохраните расчёт для съёмочной группы.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['rate','Час аренды, ₽',1,100000],['kit','Комплект света за смену, ₽',0,90000],['extra','За дополнительного гостя в час, ₽',0,40000],['included','Человек в базовой ставке',1,10]];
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
  if(page==='home')return group('Зал',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия аренды','note','textarea'));
  if(page==='services')return group('Тарифы',numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Фото зала, HTTPS','cover','url','Формат 3 к 2. Оставьте поле пустым для исходной иллюстрации.')+
    field('Фон расчёта','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Студия',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^luch-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--shade:${d.sky};--red:${d.accent}">
<header><b><svg width="35" height="35" viewBox="0 0 40 40" aria-hidden="true">${Array.from({length:12},(_,i)=>'<path d="M20 0V15" stroke="currentColor" stroke-width="4" transform="rotate('+30*i+' 20 20)"/>').join('')}</svg>${esc(d.company)}</b>
<span>Фотостудия / ${esc(d.city)}</span><nav><a href="#info">Условия</a><a href="#rent">Рассчитать аренду <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="color:inherit;vertical-align:middle"><path transform="rotate(-45 10 10)" d="M10 1v17m-7-7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a></nav></header>
<main><section class="intro"><h1>${esc(d.first)} <em>${esc(d.second)}</em></h1><p>${esc(d.lead)}</p></section>
<figure><img width="1536" height="1024" fetchpriority="high" src="${esc(d.cover||root+'hall-1536.webp')}" ${d.cover?'':'srcset="'+root+'hall-720.webp 720w, '+root+'hall-1536.webp 1536w" sizes="94vw"'} alt="Интерьер фотостудии ${esc(d.company)}">
<figcaption>${sample?'Демо · все данные условные':esc(d.city)}</figcaption><a href="#rent">от ${d.rate.toLocaleString('ru-RU')} ₽ / час <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="color:inherit;vertical-align:middle"><path transform="rotate(-45 10 10)" d="M10 1v17m-7-7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a></figure>
<section id="rent" data-rate="${d.rate}" data-extra="${d.extra}" data-included="${d.included}" data-kit="${d.kit}">
<div><small>01 / Аренда</small><h2>План съёмки</h2><p>${esc(d.note)}</p>
<div class="fields"><label>Начало<select id="start">${Array.from({length:13},(_,i)=>'<option value="'+(i+9)+'">'+(i+9)+':00</option>').join('')}</select></label>
<label>Часов<input id="hours" type="number" min="1" max="13" value="2" required></label>
<label>Человек<input id="people" type="number" min="1" max="10" value="3" required></label></div>
<label class="kit"><input type="checkbox" id="kit"> Добавить постоянный свет · ${d.kit} ₽</label></div>
<aside><small>Смета / ₽</small><div id="result" aria-live="polite"></div><button id="save">Скачать расчёт <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="color:inherit;vertical-align:middle"><path transform="rotate(0 10 10)" d="M10 1v17m-7-7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button><p>Расчёт не резервирует зал. Свободное время уточните у администратора.</p></aside></section>
<section id="info"><div><small>02 / Условия</small><h2>Перед съёмкой</h2></div><div>
<details open><summary>Как считать участников?</summary><p>Включите фотографа, моделей и всех, кто будет в зале. В стоимость входят до ${d.included} человек. За каждого следующего — ${d.extra} ₽ в час. Вместимость зала — 10 человек.</p></details>
<details><summary>Какой свет взять для видео?</summary><p>Для стабильной экспозиции добавьте комплект постоянного света со стойкой и софтбоксом. Комплект оплачивается один раз за всю съёмку.</p></details>
<details><summary>Как согласовать время?</summary><p>Сохраните расчёт, укажите желаемую дату и отправьте администратору. Дождитесь подтверждения перед тем, как приглашать команду.</p></details></div></section></main>
<footer>${sample?'Демонстрация · бронирование отключено':'<strong>'+esc(d.address)+'</strong><a href="mailto:'+esc(d.email)+'">'+esc(d.email)+'</a><a href="tel:'+esc(d.phone.replace(/[^+0-9]/g,''))+'">'+esc(d.phone)+'</a><a href="/s/'+slug+'/privacy">Политика обработки данных</a>'}<a href="#">Наверх <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="color:inherit;vertical-align:middle"><path transform="rotate(180 10 10)" d="M10 1v17m-7-7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a></footer></body></html>`;
}
