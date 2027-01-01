import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/smena/';
export const defaults={
 company:'Смена',city:'Челябинск',first:'Инструмент',second:'на время ремонта',
 lead:'Выберите инструмент и срок. Сразу покажем стоимость проката, возвратный залог и сколько денег взять с собой.',
 note:'Самовывоз по предварительной договорённости. Перед поездкой уточните наличие и время выдачи. Расходные материалы оплачиваются отдельно.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',pic2:'',pic3:'',pic4:'',
 paper:'#f5f4ed',sky:'#ffda00',ink:'#171818',accent:'#264ed8',
 item1:'Перфоратор',desc1:'Для отверстий в бетоне и демонтажа плитки. В комплекте боковая рукоятка и кейс. Бур подберите под задачу.',price1:750,bond1:4000,
 item2:'Углошлифовальная машина',desc2:'Для резки и зачистки металла. В комплекте кожух, рукоятка и ключ. Диск приобретается отдельно.',price2:550,bond2:3000,
 item3:'Шуруповёрт',desc3:'Для сборки мебели и монтажа полок. Два аккумулятора, зарядное устройство и кейс. Биты в комплект не входят.',price3:450,bond3:2500,
 item4:'Строительный фен',desc4:'Для работы с термоусадкой и снятия старых покрытий. Выдаём с плоской и круглой насадками.',price4:350,bond4:2000,
 threshold:7,discount:15,
 seoTitle:'Смена — прокат инструмента в Челябинске',
 seoDescription:'Рассчитайте прокат инструмента от суток до месяца. Сравните тарифы, узнайте размер залога и сумму к выдаче.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const slots=[1,2,3,4];
for(const n of slots){limits['item'+n]=60;limits['desc'+n]=200}
const numbers=[['threshold','Скидка от, суток',2,31],['discount','Скидка за весь срок, %',0,50],...slots.flatMap(n=>[['price'+n,'Сутки, ₽',1,100000],['bond'+n,'Возвратный залог, ₽',0,500000]])];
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
  for(const key of ['cover','pic2','pic3','pic4'])if(Object.hasOwn(input,key)&&input[key]!==''){
    try{
      if(typeof input[key]!=='string'||input[key].length>2048||/[\s\\]/.test(input[key]))throw Error();
      const url=new URL(input[key]);
      if(url.protocol!=='https:'||url.password||url.username)throw Error();
      data[key]=url.href;
    }catch{throw Error('Укажите прямую ссылку HTTPS на фото')}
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
  if(page==='home')return group('Прокат',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия выдачи','note','textarea'));
  if(page==='services')return group('Скидка',numbers.slice(0,2).map(([k,t])=>field(t,k,'number')).join(''))+slots.map(n=>group('Инструмент '+n,field('Название','item'+n)+field('Комплект','desc'+n,'textarea')+field('Сутки, ₽','price'+n,'number')+field('Залог, ₽','bond'+n,'number'))).join('');
  if(page==='design')return group('Фотографии и палитра',slots.map(n=>field('Инструмент '+n+' · HTTPS',n===1?'cover':'pic'+n,'url','Квадратное фото на однотонном фоне.')).join('')+
    field('Фон обложки','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Прокат',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Клиент скачивает расчёт и согласует выдачу с пунктом проката.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^smena-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const pic=n=>esc(d[n===1?'cover':'pic'+n]||root+n+'.webp');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css"><script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--sky:${d.sky};--accent:${d.accent}">
<header><strong><i></i>${esc(d.company)}</strong><span>${esc(d.city)}</span><a href="#rent">Расчёт</a><a href="#rules">Условия</a></header>
<main><section class="hero"><div class="copy"><small>${sample?'Демонстрация · пример цен':'Пункт проката'}</small><h1>${esc(d.first)}<br>${esc(d.second)}</h1><p>${esc(d.lead)}</p><a class="btn" href="#rent">Рассчитать прокат</a></div>
<div class="show"><div class="product"><img id="photo" src="${pic(1)}" alt="${esc(d.item1)}"><div><small id="pos">01 / 04</small><h2 id="title">${esc(d.item1)}</h2><b id="rate">${d.price1} ₽ / сутки</b></div></div>
<div class="strip" role="group" aria-label="Выберите инструмент">${slots.map(n=>`<button data-price="${d['price'+n]}" data-bond="${d['bond'+n]}" data-desc="${esc(d['desc'+n])}" aria-pressed="${n===1}"><img src="${pic(n)}" alt="${esc(d['item'+n])}"></button>`).join('')}</div></div></section>
<section id="rent" data-threshold="${d.threshold}" data-discount="${d.discount}"><div><h2>Срок и комплект</h2>
<label>Инструмент<select id="tool">${slots.map(n=>`<option value="${n}">${esc(d['item'+n])}</option>`).join('')}</select></label><p id="desc"></p>
<label>Срок от 1 до 31 суток<input type="number" id="days" min="1" max="31" step="1" required value="3"></label>
<div class="quick">${[1,3,7,14].map(n=>`<button data-days="${n}">${n} ${n===1?'сутки':'суток'}</button>`).join('')}</div>
<p>${d.discount?'От '+d.threshold+' суток действует скидка '+d.discount+'% на весь срок. Скидку округляем до рубля. Залог остаётся прежним.':'Стоимость проката равна ставке за сутки, умноженной на срок.'}</p></div>
<aside><small>Расчёт на один инструмент</small><div id="result" aria-live="polite"></div><button id="save">Скачать расчёт</button><p>Файл сохраняется на устройстве. Бронь не создаётся.</p></aside></section>
<section id="rules"><h2>Выдача и возврат</h2><div><p>${esc(d.note)}</p><details open><summary>Когда вернётся залог?</summary><p>При возврате проверим состояние инструмента и комплектность. Если всё в порядке, вернём залог полностью. Сумма проката в расчёте указана отдельно.</p></details><details><summary>Как считают сутки?</summary><p>Сутки начинаются в момент выдачи и длятся 24 часа. Если понадобится больше времени, заранее согласуйте продление с пунктом проката.</p></details><details><summary>Как получить инструмент?</summary><p>Назовите инструмент и даты при обращении. На выдаче вместе проверим работу и комплектацию, зафиксируем срок и сумму в договоре.</p></details></div></section></main>
<footer>${sample?'Демонстрационный сайт · заявки и платежи не принимаются':`${esc(d.address)} <a href="tel:${esc(d.phone.replace(/[^+0-9]/g,''))}">${esc(d.phone)}</a> <a href="mailto:${esc(d.email)}">${esc(d.email)}</a> <a href="/s/${slug}/privacy">Политика обработки данных</a>`}</footer></body></html>`;
}
