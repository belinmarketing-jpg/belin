import {escapeHTML as esc} from './storefront.mjs';
const root='/templates/krut/';
export const defaults={
 company:'Крут',city:'Челябинск',first:'Два вкуса',second:'в одной пицце',
 lead:'Соберите две половины на тонком тесте. За каждый вкус платите половину его цены. Диаметр пиццы — 30 см.',
 note:'Принимаем заказы ежедневно с 11 до 22 часов. Адрес, наличие и время доставки уточняем при подтверждении.',
 phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',pic2:'',pic3:'',pic4:'',
 paper:'#fffdf8',sky:'#d9c9ff',ink:'#211732',accent:'#532ab9',
 item1:'Пепперони',desc1:'Острые колбаски, томаты и моцарелла',price1:690,
 item2:'Маргарита',desc2:'Томатный соус, моцарелла и свежий базилик',price2:550,
 item3:'Грибная',desc3:'Шампиньоны, пармезан, тимьян и сливочный соус',price3:650,
 item4:'Груша и сыр',desc4:'Груша, голубой сыр, грецкий орех и моцарелла',price4:790,
 zone1:'Центр',zone2:'Северо-Запад',fee1:150,fee2:250,minimum:600,free:1300,
 seoTitle:'Крут — пицца из двух половин с доставкой',
 seoDescription:'Соберите пиццу из двух вкусов, выберите район или самовывоз и посмотрите итоговую стоимость с доставкой.'
};
const limits={zone1:50,zone2:50,company:28,city:48,first:24,second:24,lead:200,note:320,phone:36,email:150,address:180,operatorName:300,privacyText:25000,seoTitle:180,seoDescription:460};
const slots=[1,2,3,4];
for(const n of slots){limits['item'+n]=60;limits['desc'+n]=200}
const numbers=[['fee1','Курьер в зоне 1, ₽',0,5000],['fee2','Курьер в зоне 2, ₽',0,5000],['minimum','Минимум для доставки, ₽',0,50000],['free','Бесплатная доставка от, ₽',1,100000],...slots.map(n=>['price'+n,'Цена позиции '+n,1,100000])];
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
  if(data.free<data.minimum)throw Error('Порог бесплатной доставки ниже минимума заказа');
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
  if(page==='home')return group('Пиццерия',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Часы работы и условия','note','textarea'));
  if(page==='services')return group('Доставка',field('Первая зона','zone1')+field('Вторая зона','zone2')+numbers.slice(0,4).map(([k,t])=>field(t,k,'number')).join(''))+slots.map(n=>group('Пицца '+n,field('Название','item'+n)+field('Состав','desc'+n,'textarea')+field('Цена, ₽','price'+n,'number'))).join('');
  if(page==='design')return group('Фотографии и палитра',slots.map(n=>field('Пицца '+n+' · HTTPS',n===1?'cover':'pic'+n,'url','Квадрат, вид сверху, пицца по центру.')).join('')+
    field('Фон обложки','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Пиццерия',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Покупатель скачивает корзину и согласует заказ по контактам пиццерии.</p>';
}
export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^krut-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const pic=n=>esc(d[n===1?'cover':'pic'+n]||root+n+'.webp');
  const select=(id,label,pick)=>`<label>${label}<select id="${id}">${slots.map(n=>`<option value="${n}" ${n===pick?'selected':''}>${esc(d['item'+n])}</option>`).join('')}</select></label>`;
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css"><script defer src="${root}site.js"></script></head>
<body style="--paper:${d.paper};--sky:${d.sky};--ink:${d.ink};--accent:${d.accent}">
<header><a class="brand" href="#mix">${esc(d.company)}</a><span>${esc(d.city)}</span><a href="#menu">Меню</a><a href="#terms">Условия</a><a class="pill" href="#bag">Корзина · <b id="count">0</b></a></header>
<main><section id="mix"><div class="title"><small>${sample?'Демо · Пример меню и цен':'Пиццерия · '+esc(d.city)}</small><h1>${esc(d.first)}<br>${esc(d.second)}</h1></div>
<div class="pie"><img alt="" src="${pic(1)}"><img alt="" src="${pic(2)}"></div>
<div class="controls"><p>${esc(d.lead)}</p><div class="pair">${select('left','Слева',1)}${select('right','Справа',2)}</div><button id="add">В корзину · <span id="cost"></span></button><div role="status" id="status"></div></div></section>
<section id="menu"><h2>Пицца целиком</h2><div class="grid">${slots.map(n=>`<article data-price="${d['price'+n]}"><img loading="lazy" src="${pic(n)}" alt="${esc(d['item'+n])}"><h3>${esc(d['item'+n])}</h3><p>${esc(d['desc'+n])}</p><button aria-label="Добавить в корзину · ${esc(d['item'+n])}">Добавить · ${d['price'+n]} ₽</button></article>`).join('')}</div></section>
<section id="bag" data-min="${d.minimum}" data-free="${d.free}"><h2>Корзина</h2><div id="rows"></div><label>Как получить пиццу<select id="zone"><option value="0">Самовывоз</option>${[1,2].map(n=>`<option value="${n}" data-fee="${d['fee'+n]}">${esc(d['zone'+n])}</option>`).join('')}<option value="other">Другой район</option></select></label><p id="result" aria-live="polite"></p><button id="save" disabled>Скачать заказ</button><p>${sample?'Демо. Файл останется у вас, заказ никуда не отправится.':'Отправьте файл на почту пиццерии и дождитесь подтверждения. Скачивание само по себе заказ не оформляет.'}</p></section>
<section id="terms"><h2>До двери или с собой?</h2><p>${esc(d.note)}</p><details open><summary>Сколько стоит доставка?</summary><p>Заказ от ${d.minimum} ₽. ${esc(d.zone1)} — ${d.fee1} ₽, ${esc(d.zone2)} — ${d.fee2} ₽. От ${d.free} ₽ привезём бесплатно. Для самовывоза минимальной суммы нет.</p></details><details><summary>Можно выбрать два одинаковых вкуса?</summary><p>Да, в корзине будет одна целая пицца по цене из меню.</p></details><details><summary>Что делать, если есть аллергия?</summary><p>В меню указан краткий состав. До заказа уточните ингредиенты и условия приготовления у пиццерии.</p></details></section></main>
<footer>${sample?'Демонстрационная пиццерия · Заказы не принимаются':`${esc(d.address)} <a href="tel:${esc(d.phone.replace(/[^+0-9]/g,''))}">${esc(d.phone)}</a> <a href="mailto:${esc(d.email)}">${esc(d.email)}</a> <a href="/s/${slug}/privacy">Политика обработки данных</a>`}</footer></body></html>`;
}
