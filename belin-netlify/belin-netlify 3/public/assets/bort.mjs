import {escapeHTML as esc} from './storefront.mjs';

const root='/templates/bort/';
const specs=[
  ['length','Длина, см',50,1300],['width','Ширина, см',50,320],
  ['height','Высота, см',50,350],['capacity','Грузоподъёмность, кг',50,25000],
  ['rate','Час работы, ₽',1,50000],['minimum','Минимум часов',1,12],['km','За километр за городом, ₽',1,800]
];
const fleet=[
  ['s','Каблук',180,125,115,550,900,2,28],
  ['m','Фургон',310,180,185,1200,1350,2,35],
  ['l','Удлинённый фургон',430,204,215,1800,1800,3,46]
];
export const defaults={
  company:'Борт',city:'Челябинск',area:'По городу и области',first:'Переезд',second:'по размеру',
  lead:'Укажите, что везёте. Покажем, как груз поместится в кузове и сколько будет стоить поездка.',
  mover:600,phone:'',email:'',address:'',operatorName:'',privacyText:'',cover:'',
  note:'Согласуйте время, адреса и окончательную стоимость с диспетчером.',
  paper:'#fffaf0',sky:'#cbe9ff',ink:'#15202d',accent:'#ff542a',
  seoTitle:'Борт — грузоперевозки по Челябинску и области',
  seoDescription:'Подберите машину по размерам и весу груза. Посмотрите раскладку в кузове и рассчитайте стоимость машины, грузчиков и выезда за город.'
};
const limits={company:26,city:46,area:65,first:18,second:24,lead:185,phone:36,email:150,address:180,operatorName:300,privacyText:25000,note:220,seoTitle:180,seoDescription:460};
const numbers=[['mover','Час грузчика',1,10000]];
for(const [id,name,...data] of fleet){
  limits[id+'Name']=32;defaults[id+'Name']=name;
  specs.forEach(([key,title,min,max],i)=>{
    numbers.push([id+key,name+' · '+title,min,max]);defaults[id+key]=data[i];
  });
}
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
  if(new Set(fleet.map(([k])=>d[k+'Name'].toLowerCase())).size!==fleet.length)throw Error('Укажите разные названия автомобилей');
  return d;
}

export function editorFields(page,field){
  const group=(title,body)=>`<div class="group"><h2>${esc(title)}</h2>${body}</div>`;
  if(page==='home')return group('Грузоперевозки',field('Название','company')+field('Город','city')+
    field('Зона работы','area')+field('Заголовок · первая строка','first')+field('Вторая строка','second')+
    field('Вступление','lead','textarea')+field('Как подтвердить расчёт','note','textarea'));
  if(page==='services')return group('Переезд',field('Работа одного грузчика, ₽ за час','mover','number')+
    '<p class="hint">Укажите полезные размеры с учётом дверного проёма и выступов. Почасовой минимум действует только для машины. За городом оплачивается суммарный пробег в обе стороны.</p>')+
    fleet.map(([id])=>group('Машина '+id.toUpperCase(),field('Название',id+'Name')+specs.map(([k,label])=>field(label,id+k,'number')).join(''))).join('');
  if(page==='design')return group('Обложка и палитра',field('Иллюстрация на прозрачном фоне, HTTPS','cover','url','Пропорции 3 к 2. Оставьте поле пустым для исходной иллюстрации.')+
    field('Небо','sky','color')+field('Фон','paper','color')+field('Текст','ink','color')+field('Акцент','accent','color'));
  if(page==='contacts')return group('Диспетчерская',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Заявка открывается в почтовой программе. Диспетчер согласовывает рейс с клиентом.</p>';
}

const paths={arrow:'M3 12h17M13 5l7 7-7 7',up:'M4 20 20 4M5 4h15v15',down:'M12 3v18m-7-7 7 7 7-7',plus:'M4 12h16M12 4v16',minus:'M4 12h16',menu:'M2 8h20M2 16h20',cross:'m4 4 16 16M4 20 20 4',pin:'M12 22c3-4 8-9 8-13a8 8 0 0 0-16 0c0 4 5 9 8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',save:'M12 2v12m-5-5 5 5 5-5M4 14v6h16v-6',
  sofa:'M4 10V7q0-3 3-3h10q3 0 3 3v3M5 19v2m14-2v2M6 13h12v-1a2.5 2.5 0 0 1 5 0v4q0 3-3 3H4q-3 0-3-3v-4a2.5 2.5 0 0 1 5 0Z',
  box:'m2 6 10-5 10 5v12l-10 5-10-5Zm0 0 10 5 10-5M12 11v12M7 3.5l10 5v4',
  fridge:'M6 2h12q1 0 1 1v18q0 1-1 1H6q-1 0-1-1V3q0-1 1-1Zm0 13h12M8 9v3m0 5v2',
  desk:'M2 7h20v4H2ZM5 11v9m14-9v9M2 4h20'
};
const ic=(k,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const mark=`<svg width="50" height="38" viewBox="0 0 56 40" fill="currentColor" aria-hidden="true"><path d="M1 1h32l8 9H1zm8 14h35l8 5-8 5H9zm-8 15h40l-8 9H1z" transform="skewX(-11) translate(5 0)"/></svg>`;
const sizes=t=>`${t.length} × ${t.width} × ${t.height} см`;
const rub=v=>v.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const presets=[['sofa','Диван',225,95,87,80,1],['fridge','Холодильник',72,70,202,85,1],['box','Коробки',60,40,40,12,8],['desk','Стол',145,80,76,37,1]];
const input=(id,title,unit,value,min,max)=>`<label class="field" for="${id}">${title}<span><input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}" required aria-label="${title}, ${unit}"><i>${unit}</i></span></label>`;
const adjust=(id,title,singular,value,min,max)=>`<div class="adjust"><label for="${id}">${title}</label><div><button type="button" aria-label="Уменьшить ${singular}" data-delta="-1" data-target="${id}">${ic('minus',18)}</button><input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${value}" step="1" required><button type="button" aria-label="Увеличить ${singular}" data-delta="1" data-target="${id}">${ic('plus',18)}</button></div></div>`;
const truck=(i)=>{
  const left=[100,61,10][i];
  return `<svg viewBox="0 0 320 134" class="silhouette" aria-hidden="true">
  <path fill="var(--sky)" d="M${left} 100V${38-14*i}H223v62z"/>
  <path fill="var(--accent)" d="M229 100V41h28q6 0 10 7l19 32 14 6v14Z"/>
  <path fill="var(--ink)" d="M236 49h22l15 28h-37zM${left} 99H300v8H${left}z"/>
  <path d="M${left+12} ${50-14*i}h30m-30 6h24" stroke="var(--ink)" stroke-width="3"/>
  ${[left+31,262].map(x=>`<circle cx="${x}" cy="106" r="17" fill="var(--ink)"/><circle cx="${x}" cy="106" r="7" fill="var(--paper)"/>`).join('')}</svg>`;
};

export function render(inputData,{demo=false,preview=false,slug=''}={}){
  const d=normalizeContent(inputData),sample=demo||preview;
  if(!sample&&!/^bort-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const trucks=fleet.map(([id])=>({id,name:d[id+'Name'],...Object.fromEntries(specs.map(([key])=>[key,d[id+key]]))}));
  const config={trucks,presets,company:d.company,city:d.city,mover:d.mover,sample};
  const brand=`<a class="brand" href="#top">${mark}<strong>${esc(d.company)}</strong></a>`;
  const ask=sample?'Демонстрационный расчёт. Заявки и оплата отключены.':esc(d.note);
  const cta=`<a class="cta" href="#estimate">Рассчитать переезд ${ic('down',22)}</a>`;
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}${sample?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.paper}">
<link rel="icon" href="${root}mark.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<style>:root{--ink:${d.ink};--paper:${d.paper};--sky:${d.sky};--accent:${d.accent}}</style>
<script type="application/json" id="settings">${JSON.stringify(config).replaceAll('<','\\u003c')}</script>
<script defer src="${root}site.js"></script>
</head>
<body id="top">
<header class="wrap">${brand}<p class="city">${ic('pin',18)}${esc(d.city)}</p>
<nav id="links" aria-label="Меню сайта"><a href="#estimate">Расчёт</a><a href="#fleet">Машины</a><a href="#faq">Вопросы</a><a href="#contacts">Контакты</a></nav>
<a href="#estimate" class="nav-cta">Узнать цену ${ic('up',17)}</a>
<button id="menu" type="button" aria-label="Меню" aria-expanded="false" aria-controls="links">${ic('menu',27)}${ic('cross',27)}</button></header>
<main>
<section class="hero">
<div class="land" aria-hidden="true"><svg viewBox="0 0 1500 200" preserveAspectRatio="none"><path fill="white" opacity=".53" d="M0 180Q210 80 500 141T1050 85Q1280 -36 1500 34V201H0Z"/><path fill="white" opacity=".84" d="M0 103Q160 78 450 140T1040 116Q1350 50 1500 109V200H0Z"/></svg></div>
<div class="intro wrap"><div class="words">
  <p class="eyebrow"><span class="dot"></span>${esc(d.area)}</p>
  <h1>${esc(d.first)} <span>${esc(d.second)}<svg viewBox="0 0 430 25" preserveAspectRatio="none" aria-hidden="true"><path d="M4 21Q176 -6 424 12Q184 9 8 25Z" fill="currentColor"/></svg></span></h1>
  <p class="lead">${esc(d.lead)}</p>${cta}
</div><div class="truck">
  <picture>${d.cover?'':`<source media="(max-width: 760px)" srcset="${root}media/compact.webp">`}<img src="${esc(d.cover||root+'media/truck.webp')}" width="1460" height="973" alt="" fetchpriority="high"></picture>
</div></div></section>
<section class="wrap block" id="estimate">
  <div class="title"><h2>Что везём?</h2><p>${sample?'Демо · все тарифы приведены для примера':esc(d.area)}</p></div>
  <div class="grid">
  <div class="controls">
    <div class="presets" role="group" aria-label="Примеры груза">${presets.map(([k,name],i)=>`<button data-load="${k}" aria-pressed="${!i}">${ic(k,24)}${name}</button>`).join('')}</div>
    <p class="hint">Выберите пример или укажите свои размеры в упаковке. Для нескольких одинаковых предметов введите вес и габариты одного.</p>
    <div class="fields">${input('length','Длина','см',225,1,2000)}${input('width','Ширина','см',95,1,1000)}${input('height','Высота','см',87,1,800)}${input('weight','Вес','кг',80,1,50000)}</div>
    ${adjust('pieces','Количество предметов','количество предметов',1,1,50)}
    <div class="sub"><h3>Машина и команда</h3><button id="reset">Сбросить</button></div>
    ${adjust('hours','Часов на переезд','число часов',2,1,12)}
    ${adjust('crew','Грузчиков','число грузчиков',2,0,4)}
    <div class="distance">${input('km','Пробег за городом','км',0,0,3000)}<p>Сложите километры за чертой города туда и обратно. Для поездки по городу оставьте 0.</p></div>
    <a class="jump" href="#result">К расчёту ${ic('down',17)}</a>
    <noscript>Включите JavaScript для расчёта стоимости.</noscript>
  </div>
  <aside id="result" aria-label="Предварительный расчёт">
    <div class="sheet">
      <div class="stamp"><span>Схема загрузки</span><span>Вид сверху</span></div>
      <div id="map" role="img" aria-label="План кузова"></div>
      <div class="legend"><span id="size"></span><span id="mass"></span></div>
      <div id="choices" role="group" aria-label="Сравнить машины"></div>
      <div id="status" role="status"></div>
      <div id="quote">
        <h3 id="choice"></h3><p id="reason"></p>
        <dl id="bill"></dl>
        <div class="total" aria-live="polite"><span>Итого</span><strong id="sum"></strong></div>
        <p class="fine">${ask}</p>
${sample?'':`<a class="cta" id="email" href="mailto:${esc(d.email)}">Написать диспетчеру ${ic('up')}</a>`}
        <button id="save">Скачать расчёт ${ic('save',19)}</button>
        <p id="feedback" role="status"></p><textarea id="manual" hidden readonly aria-label="Текст расчёта"></textarea>
      </div>
    </div>
  </aside></div>
</section>
<section class="wrap block" id="fleet">
 <div class="title"><h2>Наши машины</h2><p>Полезные размеры кузова · длина, ширина, высота</p></div>
 <div class="cars">${trucks.map((t,i)=>`<article>${truck(i)}
 <div class="model"><b>${t.id.toUpperCase()}</b><h3>${esc(t.name)}</h3></div>
 <p>${sizes(t)} · до ${t.capacity} кг</p>
 <strong>${rub(t.rate)}/ч</strong><p>Минимум ${t.minimum} ч · за городом ${rub(t.km)}/км</p>
 <a href="#estimate" data-car="${t.id}">Проверить груз ${ic('up',18)}</a></article>`).join('')}</div>
 <p class="hint">Работа грузчика — ${rub(d.mover)} за час на человека. Минимальный заказ машины не увеличивает оплачиваемые часы грузчиков.</p>
</section>
<section class="wrap block faq" id="faq"><h2>Вопросы</h2>
<div>${[
 ['Как измерить груз?','Измерьте крайние точки с упаковкой и выступающими деталями. Высоту укажите в том положении, в котором поедет вещь. Схема допускает поворот на полу и сохраняет верх груза сверху.'],
 ['Как вы выбираете машину?','Сравниваем высоту, общий вес и раскладку одинаковых предметов рядами в один слой. Из подходящих вариантов предлагаем самый выгодный по вашему тарифу. Можно выбрать другую машину и сравнить стоимость.'],
 ['Можно посчитать разные вещи вместе?','Схема рассчитана на один тип предметов за раз. Для смешанного груза, сложной формы, погрузки в несколько ярусов или нестандартного проёма нужна проверка диспетчера.'],
 ['Что входит в расчёт?','Учитываем полные часы работы машины и грузчиков, минимум заказа автомобиля и пробег за городом. Время в пути входит в выбранные часы. Упаковку, разборку мебели, подъём по лестнице и платные дороги согласуем отдельно.'],
 ['Расчёт уже оформляет заказ?',sample?'В демо можно сохранить расчёт. Контакты не запрашиваем, заказ не создаётся.':'Пришлите расчёт диспетчеру. Он проверит условия погрузки и крепления, уточнит адреса и подтвердит стоимость и время.']
 ].map(([q,a])=>`<details><summary>${esc(q)}${ic('plus',24)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
</main>
<footer id="contacts"><div class="wrap">
 <div class="row">${brand}<div><strong>${esc(d.city)}</strong><p>${sample?'Демонстрационный сайт':esc(d.address)}</p></div>
 ${sample?cta:`<div class="contacts"><a href="tel:${d.phone.replace(/[^\d+]/g,'')}">${esc(d.phone)}</a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div>`}</div>
 <div class="bottom"><span>${sample?'Демо · заказ отключён':esc(d.company)}</span>
${sample?'':`<a href="/s/${slug}/privacy">Политика обработки данных</a>`}
 <a href="${demo?root:'https://belin.su'}">${demo?'О шаблоне «Борт»':'BELIN'} ↗</a></div>
</div></footer>
</body></html>
`;
}
