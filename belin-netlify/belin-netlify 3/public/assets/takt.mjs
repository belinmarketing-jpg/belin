import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/takt/';
export const defaults={
 company:'Такт',city:'Челябинск',first:'Окна с видом',second:'на ваш бюджет',
 lead:'Выберите размер и способ открывания. Сразу покажем чертёж и стоимость каждого элемента окна.',
 note:'Перед заказом мастер проверит проём и согласует комплектацию. Доставка и отделка откосов считаются отдельно.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
 paper:'#fbf6e9',sky:'#b7d6db',ink:'#103d37',accent:'#f7bd4b',
 glass:6400,sash:3400,fit:1800,
 seoTitle:'Такт — пластиковые окна с расчётом по размерам',
 seoDescription:'Сравните глухое окно и варианты с открывающимися створками. Укажите размеры в миллиметрах, посмотрите схему и сохраните смету с монтажом или без него.'
};
const limits={company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const numbers=[['glass','Рама со стеклопакетом за м², ₽',1,100000],['sash','Доплата за открывающуюся створку, ₽',1,90000],['fit','Монтаж за м², ₽',1,40000]];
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
  if(page==='home')return group('Окна',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Условия замера','note','textarea'));
  if(page==='services')return group('Тарифы',numbers.map(([key,title])=>field(title,key,'number')).join(''));
  if(page==='design')return group('Обложка и палитра',field('Вид из окна, HTTPS','cover','url','Пейзаж. Оставьте поле пустым для исходной иллюстрации.')+
    field('Небо','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Салон',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Расчёт можно скачать и отправить по почте.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^takt-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${sample?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css"><script defer src="${root}site.js"></script></head>
<body style="--ink:${d.ink};--paper:${d.paper};--sky:${d.sky};--accent:${d.accent}">
<header><strong><i></i>${esc(d.company)}</strong><nav><a href="#estimate">Конструктор</a><a href="#faq">Замер и монтаж</a></nav><span>${esc(d.city)}</span></header>
<main><section class="intro"><div class="copy">
<small>Оконная мастерская ${sample?' / Демо':''}</small>
<h1>${esc(d.first)}<br><em>${esc(d.second)}</em></h1>
<p>${esc(d.lead)}</p><a class="button" href="#estimate">Собрать окно <b>↓</b></a></div>
<div class="scene"><div class="arch"><img src="${esc(d.cover||root+'lake.svg')}" alt="Вид из окна"></div><span>01 / 02　 Арочное окно</span></div></section>
<section id="estimate" data-glass="${d.glass}" data-sash="${d.sash}" data-fit="${d.fit}">
<div><small>02 / 02　 Прямоугольное окно</small><h2>Соберите своё</h2>
<div id="frame" aria-hidden="true"></div><p id="caption"></p></div>
<div class="panel"><div class="pair"><label>Ширина, мм<input type="number" id="w" value="1400" min="1000" max="2000" required></label>
<label>Высота, мм<input type="number" id="h" value="1500" min="900" max="2100" required></label></div>
<label>Какие створки открываются?<select id="side"><option value="0">Обе глухие</option><option value="1" selected>Только правая</option><option value="2">Обе створки</option></select></label>
<label><input type="checkbox" id="fit" checked> Включить монтаж</label>
<output aria-live="polite"></output><button class="button" id="save">Скачать смету <b>↓</b></button>
<p>${esc(d.note)}</p>${sample?'<p>Демонстрационные цены. Заявки и оплата отключены.</p>':''}</div></section>
<section id="faq"><h2>До замера</h2><div>
<details open><summary>Какие размеры указывать?</summary><p>Для оценки введите примерные габариты рамы в миллиметрах. Калькулятор рассчитан на ширину 1000–2000 мм и высоту 900–2100 мм. В производство пойдут размеры после замера.</p></details>
<details><summary>Можно рассчитать арку?</summary><p>Цены здесь приведены для прямоугольных окон с двумя секциями. Для арки нужен отдельный чертёж. Подготовьте фото проёма и укажите высоту в центре и по краям.</p></details>
<details><summary>Как договориться о монтаже?</summary><p>Сохраните расчёт, отправьте его мастеру и укажите район. После замера согласуйте итоговую смету и выберите день монтажа.</p></details></div></section></main>
<footer>${sample?'<a href="/templates/takt/">Вернуться к описанию шаблона</a>':`<strong>${esc(d.company)}</strong><span>${esc(d.address)}</span><a href="tel:${d.phone.replace(/[^+0-9]/g,'')}">${esc(d.phone)}</a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a><a href="/s/${slug}/privacy">Политика обработки данных</a>`}</footer></body></html>`;
}
