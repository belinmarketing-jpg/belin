import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/ritm/';
export const defaults={
 company:'Ритм',city:'Челябинск',first:'Сайкл',second:'в своём ритме',
 lead:'Выберите утренние и вечерние тренировки. Посчитаем, как выгоднее ходить в студию ближайшие четыре недели.',
 note:'Абонемент действует 28 дней с первого занятия. Время и свободные места подтвердите у администратора. Перенос пропущенных занятий в расчёт не входит.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#ebeaff',sky:'#ff532e',ink:'#10101c',accent:'#3533d7',
 rate:950,four:3400,eight:6000,twelve:7800,
 morning:'Старт',evening:'Драйв',early:'08:00',late:'19:30',
 am:'35 минут. Знакомство с велосипедом, настройка посадки и короткие отрезки под музыку. Для первого визита приходите за 15 минут.',
 pm:'45 минут. Чередуем ровный темп и ускорения под электронную музыку. Сопротивление на велосипеде каждый выбирает сам.',
 seoTitle:'Ритм — студия сайкла и подбор абонемента',
 seoDescription:'Составьте расписание тренировок на велотренажёрах и сравните разовые посещения с абонементами на 4, 8 и 12 занятий.'
};
const limits={morning:36,evening:36,early:5,late:5,am:350,pm:350,company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['rate','Разовое занятие, ₽',1,100000],['four','Четыре занятия, ₽',1,500000],['eight','Восемь занятий, ₽',1,500000],['twelve','Двенадцать занятий, ₽',1,500000]];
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
  if(![data.early,data.late].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||data.early>='12:00'||data.late<'12:00')throw Error('Укажите утреннее и вечернее время в формате ЧЧ:ММ');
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
  if(page==='home')return group('Студия',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия абонемента','note','textarea'));
  if(page==='services')return group('Расписание и цены',field('Утренний класс','morning')+field('Утро, ЧЧ:ММ','early')+field('Описание','am','textarea')+field('Вечерний класс','evening')+field('Вечер, ЧЧ:ММ','late')+field('Описание','pm','textarea')+numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Фото студии, HTTPS','cover','url','Квадратное фото. Оставьте поле пустым для исходной иллюстрации.')+
    field('Акцент афиши','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Студия',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^ritm-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--sky:${d.sky};--accent:${d.accent}">
<header><strong><i></i>${esc(d.company)}</strong><a href="#classes">Тренировки</a><a href="#plan">Расписание</a><a href="#faq">Вопросы</a></header>
<main><section class="hero"><div><small>${esc(d.city)} · ${sample?'Демо / пример цен и расписания':'Велостудия'}</small><h1>${esc(d.first)}<br>${esc(d.second)}</h1><p>${esc(d.lead)}</p><a class="btn" href="#plan">Подобрать абонемент</a></div>
<figure><img src="${esc(d.cover||root+'ride.webp')}" ${d.cover?'':`srcset="${root}ride-640.webp 640w, ${root}ride.webp 1152w" sizes="(max-width:740px) 94vw, 45vw"`} width="1152" height="1152" alt="Занятие в студии сайкла" fetchpriority="high"></figure></section>
<section id="classes"><h2>Два темпа</h2>${[[d.morning,d.early,d.am],[d.evening,d.late,d.pm]].map(([name,time,desc])=>`<article><time>${esc(time)}</time><h3>${esc(name)}</h3><p>${esc(desc)}</p></article>`).join('')}</section>
<section id="plan"><small>Понедельник — пятница</small><h2>Ваша неделя</h2>
<p>Выберите по одному занятию в удобные дни. Повторим неделю четыре раза и сравним варианты оплаты. Чтобы убрать занятие, нажмите на него ещё раз.</p>
<div class="week">${['Пн','Вт','Ср','Чт','Пт'].map(day=>`<div><b>${day}</b>${[d.early,d.late].map(t=>`<button data-day="${day}" aria-pressed="false" aria-label="${day} ${esc(t)}">${esc(t)}</button>`).join('')}</div>`).join('')}</div>
<div class="bill"><div><h3>Стоимость</h3>${[[1,d.rate],[4,d.four],[8,d.eight],[12,d.twelve]].map(([n,rate])=>`<div class="price" data-n="${n}" data-rate="${rate}">${n===1?'Разовое':n+' зан.'}<b>${rate.toLocaleString('ru')} ₽</b></div>`).join('')}</div>
<aside><div id="result" aria-live="polite"></div><button id="save" disabled>Скачать план</button><button id="reset">Сбросить</button></aside></div>
<p>${esc(d.note)}</p></section>
<section id="faq"><h2>Первый визит</h2><details open><summary>Как выбрать время?</summary><p>Оба формата проходят по будням. Выберите время в расписании и скачайте план. Наличие мест уточните в студии. Сам план ничего не бронирует.</p></details>
<details><summary>Почему в расчёте несколько абонементов?</summary><p>Сравниваем разовые визиты и сочетания пакетов на 4, 8 и 12 занятий. Для расчёта считаем, что пакеты можно совмещать в течение одних и тех же 28 дней. Если два варианта стоят одинаково, показываем вариант с меньшим числом покупок.</p></details>
<details><summary>Что взять с собой?</summary><p>Спортивную форму, чистые кроссовки, полотенце и воду. Перед первым занятием тренер поможет настроить велосипед.</p></details></section></main>
<footer>${sample?'Демо студии · без записи и оплаты':`${esc(d.address)} <a href="tel:${esc(d.phone.replace(/[^+0-9]/g,''))}">${esc(d.phone)}</a> <a href="mailto:${esc(d.email)}">${esc(d.email)}</a> <a href="/s/${slug}/privacy">Политика обработки данных</a>`}</footer></body></html>`;
}
