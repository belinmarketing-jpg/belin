import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/potok/';
export const defaults={
 company:'Поток',city:'Челябинск',first:'Сантехник',second:'на дом',
 lead:'Заменим смеситель и сифон, подключим стиральную машину. Узнайте стоимость работ и сколько времени заложить на визит.',
 note:'Расчёт для готовых выводов воды и канализации в пределах города. Техника, комплектующие и переделка труб оплачиваются отдельно.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#f5fbf9',sky:'#d5f7f1',ink:'#073b43',accent:'#006d68',
 tap:1500,drain:900,washer:1800,removal:350,tapTime:45,drainTime:30,washerTime:60,removeTime:15,
 seoTitle:'Поток — установка сантехники и подключение стиральных машин',
 seoDescription:'Выберите смеситель, сифон или стиральную машину. Посмотрите смету с демонтажем, длительность визита и список того, что подготовить к приезду сантехника.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['tap','Смеситель, ₽',1,100000],['drain','Сифон, ₽',1,100000],['washer','Стиральная машина, ₽',1,100000],['removal','Демонтаж за единицу, ₽',0,100000],['tapTime','Смеситель, мин',1,240],['drainTime','Сифон, мин',1,240],['washerTime','Машина, мин',1,240],['removeTime','Демонтаж, мин',1,180]];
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
  if(page==='home')return group('Сервис',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия выезда','note','textarea'));
  if(page==='services')return group('Тарифы',numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Обложка, HTTPS','cover','url','Формат 3 к 2. Оставьте поле пустым для исходной иллюстрации.')+
    field('Фон расчёта','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Сервис',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^potok-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const jobs=[
    ['tap','Смеситель','Установим смеситель на мойку или раковину, подключим подводку и проверим соединения.','Фото подводки под раковиной и модель смесителя'],
    ['drain','Сифон','Соберём сифон, подключим к сливу и проверим, как уходит вода.','Фото слива и места под мойкой'],
    ['washer','Стиральная машина','Выставим машину по уровню, подключим к готовым выводам и запустим пробный цикл.','Модель машины и фото места установки']
  ];
  const mark='<svg width="44" height="38" viewBox="0 0 44 38" aria-hidden="true"><path d="M2 12Q12 2 22 12T42 12M2 22Q12 12 22 22T42 22M2 32Q12 22 22 32T42 32" fill="none" stroke="currentColor" stroke-width="5"/></svg>';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--shade:${d.sky};--hot:${d.accent}">
<header><b>${mark}${esc(d.company)}</b><span>${esc(d.city)}</span><nav><a href="#visit">Услуги и цены</a><a href="#faq">Частые вопросы</a></nav><a class="pill" href="#contacts">Контакты</a></header>
<main><section class="hero"><img width="1536" height="1024" fetchpriority="high" src="${esc(d.cover||root+'tap-1536.webp')}" ${d.cover?'':'srcset="'+root+'tap-800.webp 800w, '+root+'tap-1536.webp 1536w" sizes="96vw"'} alt="Сантехника · ${esc(d.company)}">
<div><small>${sample?'Демо · все данные условные':esc(d.city)}</small>
<h1>${esc(d.first)}<br><i>${esc(d.second)}</i></h1><p>${esc(d.lead)}</p>
<a class="pill" href="#visit">Спланировать визит <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1v17m-7-7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="2"/></svg></a></div></section>
<section id="visit" data-cost="${d.removal}" data-time="${d.removeTime}"><h2>Что нужно установить?</h2>
<p>Выберите по одному прибору каждого вида. Если старый ещё на месте, отметьте демонтаж — ${d.removal} ₽ и ${d.removeTime} мин за прибор.</p>
<div class="list">${jobs.map(([id,label,desc,prep])=>`<article data-price="${d[id]}" data-minutes="${d[id+'Time']}" data-prep="${prep}">
<label><input type="checkbox" id="${id}"><strong>${label}</strong></label><p>${desc}</p>
<b>${d[id].toLocaleString('ru-RU')} ₽ · ${d[id+'Time']} мин</b>
<label><input type="checkbox" disabled id="${id}Off">Снять старый прибор</label></article>`).join('')}</div>
<div class="plan"><div><h3>План визита</h3><div id="result" aria-live="polite"></div></div>
<div><label for="start">Начало работ, с 9 до 19 часов</label><input id="start" type="time" value="10:00" min="09:00" max="19:00" required>
<button id="save" class="pill" disabled>Скачать план</button></div></div><p>${esc(d.note)} Время ориентировочное. Расчёт не бронирует выезд.</p></section>
<section id="faq"><h2>Перед выездом</h2>
<details open><summary>Как договориться о визите?</summary><p>Скачайте план и передайте его мастеру вместе с желаемой датой и фотографиями из списка. Мастер подтвердит время и стоимость после просмотра.</p></details>
<details><summary>Кто покупает расходники?</summary><p>Можно подготовить свои или согласовать список с мастером. Шланги, переходники и крепления в расчёт не входят.</p></details>
<details><summary>Нужно установить два смесителя. Как их учесть?</summary><p>План рассчитан на один прибор каждого вида. Для нескольких одинаковых приборов сообщите мастеру их количество и место установки каждого.</p></details></section></main>
<footer id="contacts"><b>${mark}${esc(d.company)}</b>${sample?'<span>'+esc(d.city)+' · демонстрация без вызова мастера</span>':'<strong>'+esc(d.address)+'</strong><a href="mailto:'+esc(d.email)+'">'+esc(d.email)+'</a><a href="tel:'+esc(d.phone.replace(/[^+0-9]/g,''))+'">'+esc(d.phone)+'</a><a href="/s/'+slug+'/privacy">Политика обработки данных</a>'}<a href="#">Наверх</a></footer></body></html>`;
}
