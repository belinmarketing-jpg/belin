import {escapeHTML as esc} from './storefront.mjs';

const root='/templates/dubl/';
const services=[
  ['short','Под машинку',1000,30,'Одна длина или плавный переход. Подровняем виски и окантовку.'],
  ['crop','Кроп',1600,45,'Короткие виски, фактурный верх и чёлка. Покажем, как уложить дома.'],
  ['long','На ножницах',1900,60,'Сохраним длину и придадим форму. Для прямых и вьющихся волос.'],
  ['beard','Борода',900,30,'Снимем лишнюю длину, оформим контур щёк и шеи, подровняем усы.']
];
const barbers=[
  ['max','Макс','Точные переходы и короткие формы','12356','10:00-14:00, 15:00-19:00'],
  ['ira','Ира','Удлинённые стрижки и кудри','23467','11:00-15:00, 16:00-21:00'],
  ['tim','Тимур','Текстурные стрижки и кроп','13457','10:00-13:00, 14:00-18:00'],
  ['lev','Лев','Классика и моделирование бороды','12456','12:00-16:00, 17:00-21:00']
];
const photos=[['duo','Обложка'],...services,...barbers];
export const defaults={
  company:'Дубль', headline:'Пора', line:'стричься', city:'Челябинск',
  intro:'Приходите один или вдвоём. Подберём двух барберов на одно время.',
  address:'',email:'',phone:'',operatorName:'',privacyText:'',offset:5,
  terms:'Отправьте план администратору и дождитесь подтверждения времени.',
  primary:'#0a2fdc',accent:'#e5ff51',paper:'#f8f6ee',ink:'#171818',
  seoTitle:'Дубль — барбершоп в Челябинске. Стрижки и оформление бороды',
  seoDescription:'Выберите стрижку и мастера для себя или двоих. Сравните графики барберов, узнайте время окончания визита и стоимость для каждого гостя.'
};
const limits={company:28,city:46,headline:18,line:18,intro:200,address:180,email:150,phone:36,operatorName:300,privacyText:25000,terms:270,seoTitle:180,seoDescription:460};
const numeric=[['offset','Часовой пояс',-12,14]];
for(const [id,title,price,minutes,text] of services){
  Object.assign(defaults,{[id+'Name']:title,[id+'Price']:price,[id+'Min']:minutes,[id+'Text']:text});
  limits[id+'Name']=44;limits[id+'Text']=170;
  numeric.push([id+'Price',title+' · цена',1,250000],[id+'Min',title+' · минуты',15,240]);
}
for(const [id,name,text,days,times] of barbers){
  Object.assign(defaults,{[id+'Name']:name,[id+'Text']:text,[id+'Days']:days,[id+'Times']:times});
  limits[id+'Name']=36;limits[id+'Text']=110;limits[id+'Days']=7;limits[id+'Times']=150;
}
for(const [id] of photos)defaults[id+'Image']='';

export function intervals(raw){
  const blocks=[];
  for(const row of raw.split(',')){
    const parts=row.trim().match(/^([01]?\d|2[0-3]):(00|15|30|45)\s*[-–—]\s*([01]?\d|2[0-3]):(00|15|30|45)$/);
    if(!parts)throw Error('Укажите интервалы через запятую, например 09:00-13:00, 14:00-18:00');
    const start=+parts[1]*60+Number(parts[2]),end=+parts[3]*60+Number(parts[4]);
    if(end<=start||start<(blocks.at(-1)?.[1]||0))throw Error('Проверьте начало, конец и порядок интервалов');
    if(blocks.at(-1)?.[1]===start)blocks[blocks.length-1][1]=end;
    else blocks.push([start,end]);
  }
  return blocks;
}
export function normalizeContent(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Проверьте настройки сайта');
  const d={...defaults};
  for(const [key,max] of Object.entries(limits)){
    if(!Object.hasOwn(input,key))continue;
    if(typeof input[key]!=='string'||input[key].length>max)throw Error('Поле '+key+' допускает до '+max+' знаков');
    d[key]=input[key].trim();
  }
  for(const [key,title,low,high] of numeric){
    if(!Object.hasOwn(input,key))continue;
    const value=input[key];
    if(!Number.isSafeInteger(value)||value<low||value>high)throw Error(`${title} — целое число от ${low} до ${high}`);
    d[key]=value;
  }
  for(const key of ['primary','ink','paper','accent']){
    if(!Object.hasOwn(input,key))continue;
    if(typeof input[key]!=='string'||!/^#[a-f0-9]{6}$/i.test(input[key]))throw Error('Выберите цвет из палитры');
    d[key]=input[key];
  }
  for(const [id] of photos){
    const key=id+'Image';
    if(!Object.hasOwn(input,key)||input[key]==='')continue;
    try{
      const value=input[key];
      if(typeof value!=='string'||value.length>2048||/[\s\\]/.test(value))throw Error();
      const url=new URL(value);
      if(url.protocol!=='https:'||url.password||url.username)throw Error();
      d[key]=url.href;
    }catch{throw Error('Укажите прямую ссылку HTTPS на изображение')}
  }
  for(const [id,title] of services)if(d[id+'Min']%15)throw Error(title+' · длительность должна быть кратна 15 минутам');
  for(const [id] of barbers){
    const days=d[id+'Days'];
    if(!/^[1-7]+$/.test(days)||new Set(days).size!==days.length)throw Error('Рабочие дни указываются цифрами от 1 до 7 без повторов');
    intervals(d[id+'Times']);
  }
  return d;
}

function menu(d){
  return {
    items:services.map(([id])=>({id,name:d[id+'Name'],price:d[id+'Price'],mins:d[id+'Min'],text:d[id+'Text']})),
    people:barbers.map(([id])=>({id,name:d[id+'Name'],days:d[id+'Days'],shifts:intervals(d[id+'Times']),text:d[id+'Text']}))
  };
}

export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику');
  if(!/^[a-zа-яё\d._+-]+@[a-zа-яё\d.-]+\.[a-zа-яё\d.-]+$/i.test(d.email)||!/^\+?[\d ()-]+$/.test(d.phone)||!/^\d{10,15}$/.test(d.phone.replace(/\D/g,''))||!d.address)throw Error('Укажите адрес, телефон и электронную почту барбершопа');
  if(Object.keys(limits).some(k=>!d[k]))throw Error('Заполните названия, описания и настройки поиска');
  const {items,people}=menu(d);
  if(new Set(people.map(p=>p.name.toLowerCase())).size!==people.length)throw Error('Укажите разные имена барберов, при необходимости добавьте фамилию');
  const max=Math.max(...items.slice(0,3).map(i=>i.mins))+items[3].mins;
  if(!people.some(p=>p.shifts.some(([a,b])=>b-a>=max)))throw Error('Проверьте, помещается ли самая длинная стрижка с оформлением бороды в смену');
  const min=Math.min(...items.map(i=>i.mins));
  const shared=people.some(p=>people.some(q=>p!==q&&[...p.days].some(k=>q.days.includes(k))&&
    p.shifts.some(([a,b])=>q.shifts.some(([c,e])=>Math.min(b,e)-Math.max(a,c)>=min))));
  if(!shared)throw Error('Для визита вдвоём нужно общее рабочее время хотя бы у двух мастеров');
  return d;
}

export function editorFields(page,field){
  const group=(title,body)=>`<div class="group"><h2>${esc(title)}</h2>${body}</div>`;
  if(page==='home')return group('Барбершоп',field('Название','company')+field('Город','city')+
    field('Заголовок · первая строка','headline')+field('Вторая строка без точки','line')+
    field('Описание','intro','textarea')+field('Как подтвердить время','terms','textarea'));
  if(page==='services')return group('Расписание',field('Смещение от UTC в часах','offset','number')+
    '<p class="hint">Все четыре мастера выполняют любую услугу. Четвёртую услугу можно добавить к стрижке. Указывайте длительность с шагом в 15 минут. Дни недели задаются цифрами от 1 до 7, начиная с понедельника. Разделяйте интервалы запятой, например 10:00-13:00, 14:00-19:00. Сайт не проверяет занятость по другим календарям.</p>')+
    services.map(([id,title])=>group(title,field('Название услуги',id+'Name')+field('Описание',id+'Text','textarea')+
      field('Стоимость, ₽',id+'Price','number')+field('Длительность, мин',id+'Min','number')+field('Фото, ссылка HTTPS',id+'Image','url'))).join('')+
    barbers.map(([id],i)=>group('Барбер '+(i+1),field('Имя',id+'Name')+field('Специализация',id+'Text')+
      field('Рабочие дни',id+'Days')+field('Рабочие интервалы',id+'Times')+field('Портрет, ссылка HTTPS',id+'Image','url'))).join('');
  if(page==='design')return group('Обложка и палитра',field('Главная фотография, ссылка HTTPS','duoImage','url','Для мобильной версии разместите главный объект ближе к центру. Фото услуг и мастеров меняются в разделе «Услуги и цены».')+
    field('Фон обложки','primary','color')+field('Акцент','accent','color')+field('Фон страницы','paper','color')+field('Текст','ink','color'));
  if(page==='contacts')return group('Контакты',field('Адрес','address')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Заявка открывается в почтовой программе клиента. Время подтверждает администратор.</p>';
}
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const paths={
  arrow:'M4 20 20 4M5 4h15v15',right:'M2 12h20m-7-7 7 7-7 7',down:'M12 2v20l-7-7m14 0-7 7',
  menu:'M1 8h22M1 16h22',close:'M4 4 20 20M4 20 20 4',plus:'M3 12h18M12 3v18',
  save:'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5',select:'M5 9l7 7 7-7',
  clock:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 6v6l4 2'
};
const icon=(key,width=21)=>`<svg width="${width}" height="${width}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
const cuts=`<svg aria-hidden="true" viewBox="0 0 55 42" fill="currentColor"><path d="M17 0h15L15 42H0zm23 0h15L38 42H23z"/></svg>`;
const stamp=`<svg aria-hidden="true" viewBox="0 0 140 140"><defs><path id="ring" d="M70 70m-51 0a51 51 0 1 1 102 0a51 51 0 1 1-102 0"/></defs>
<circle cx="70" cy="70" r="69" fill="var(--acid)"/><circle cx="70" cy="70" r="43" fill="none" stroke="currentColor"/>
<text font-size="12" font-weight="760" fill="currentColor"><textPath href="#ring" textLength="317">ЗАПИСЬ НА ДВОИХ ✳ ЗАПИСЬ НА ДВОИХ ✳ </textPath></text>
<g transform="rotate(18 70 70)" fill="none" stroke="currentColor" stroke-width="4">
<circle cx="56" cy="91" r="8"/><circle cx="83" cy="91" r="8"/><path d="M60 84 89 41M79 84 50 41M49 95l-6 2"/></g>
<circle cx="70" cy="69" r="2" fill="var(--acid)"/></svg>`;

export function render(input,{slug='',demo=false,preview=false}={}){
  const d=normalizeContent(input),sample=preview||demo;
  if(!sample&&!/^dubl-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const {items,people}=menu(d);
  const config={items,people,sample,company:d.company,city:d.city,address:sample?'':d.address,offset:d.offset};
  const image=id=>esc(d[id+'Image']||root+'media/'+id+'.webp');
  const phone=d.phone.replace(/[^\d+]/g,'');
  const brand=`<a href="#top" class="brand">${cuts}<strong>${esc(d.company)}</strong></a>`;
  const note=preview?'Предпросмотр · запись отключена':'Демо · цены и графики для примера';
  const ask=sample?'В демо можно сохранить план. Запись не создаётся, данные никуда не отправляются.':esc(d.terms);
  const guest=i=>`<fieldset data-guest="${i}">
    <legend><span>0${i+1}</span> ${i?'Второй гость':'Первый гость'}</legend>
    <div class="selects">
      <label>Услуга<span><select id="service${i}">${items.map((s,k)=>`<option value="${s.id}" ${k===(i?0:1)?'selected':''}>${esc(s.name)} · ${rub(s.price)}</option>`).join('')}</select>${icon('select',17)}</span></label>
      <label>Барбер<span><select id="person${i}"><option value="">Любой барбер</option>${people.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>${icon('select',17)}</span></label>
    </div>
    <label class="extra"><input type="checkbox" id="extra${i}"><span>Добавить услугу «${esc(items[3].name)}»</span><small>+${rub(items[3].price)} · ${items[3].mins} мин</small></label>
  </fieldset>`;
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}${sample?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.primary}">
<link rel="icon" href="${root}mark.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/oswald-cyrillic-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<style>:root{--blue:${d.primary};--acid:${d.accent};--paper:${d.paper};--ink:${d.ink}}</style>
<script type="application/json" id="settings">${JSON.stringify(config).replaceAll('<','\\u003c')}</script>
<script defer src="${root}site.js"></script>
</head>
<body id="top">
<header><div class="wrap head">${brand}
<nav id="nav" aria-label="Меню сайта"><a href="#services">Услуги и цены</a><a href="#team">Барберы</a><a href="#faq">Вопросы</a><a href="#contacts">Контакты</a></nav>
<a href="#visit" class="top-link">Записаться ${icon('arrow',17)}</a>
<button id="toggle" type="button" aria-expanded="false" aria-label="Меню" aria-controls="nav">${icon('menu',28)}${icon('close',28)}</button>
</div></header>
<main>
<section class="hero${d.duoImage?' custom':''}">
 <div class="wrap copy">
   <p class="eyebrow"><i></i> Барбершоп · ${esc(d.city)}</p>
   <h1><span>${esc(d.headline)}</span> <span>${esc(d.line)}<b>.</b></span></h1>
   <p class="lead">${esc(d.intro)}</p>
   <a class="button" href="#visit">Подобрать время ${icon('arrow')}</a>
 </div>
 <picture>${d.duoImage?'':`<source media="(max-width: 700px)" srcset="${root}media/duo-s.webp">`}<img src="${image('duo')}" width="1672" height="941" alt="" fetchpriority="high"></picture>
 <a href="#visit" id="double" aria-label="Запись на двоих">${stamp}</a>
</section>
<section class="wrap block" id="services">
 <div class="section-top"><h2>Услуги и цены</h2><p>${sample?note:'Выберите услугу, чтобы подобрать время.'}</p></div>
 <div class="menu">${items.map((s,i)=>`<article>
  <a href="#visit" data-service="${s.id}" aria-label="Выбрать услугу «${esc(s.name)}»">
    <div class="shot"><img alt="${esc(s.name)}" width="600" height="600" loading="lazy" src="${image(s.id)}"><span>0${i+1}</span><b>${icon('arrow',24)}</b></div>
    <h3>${esc(s.name)}</h3><div class="price"><strong>${rub(s.price)}</strong><span>${s.mins} мин</span></div>
  </a><p>${esc(s.text)}</p>
 </article>`).join('')}</div>
</section>
<section id="visit">
<div class="wrap block">
 <div class="section-top"><h2>Ваш визит</h2><p>${sample?note:'Подбираем время по графикам барберов'}</p></div>
 <div class="planner">
  <div class="settings">
   <div class="switch" role="group" aria-label="Сколько гостей"><button type="button" data-count="1" aria-pressed="false">Один</button><button type="button" data-count="2" aria-pressed="true">Вдвоём</button></div>
   <p id="explain">Два барбера начинают одновременно. Каждый работает со своим гостем.</p>
   ${guest(0)}${guest(1)}
   <div class="time-head"><h3>День и время</h3><button type="button" id="soon">Ближайшее</button></div>
   <p>На неделю с завтрашнего дня · ${esc(d.city)}, местное время</p>
   <div id="days" role="group" aria-label="Дата визита"></div>
   <div id="periods" role="group" aria-label="Часть дня">${['До 12','12–17','С 17'].map((name,i)=>`<button data-period="${i}">${name}</button>`).join('')}</div>
   <div id="times" role="group" aria-label="Начало визита"></div>
   <p id="empty" role="status" hidden></p>
   <button id="flexible" type="button" hidden>Подобрать других барберов</button>
   <a class="go-result" href="#result">К плану визита ${icon('down',17)}</a>
  </div>
  <aside id="result" aria-label="План визита">
   <div class="ticket">
    <div class="ticket-top">${cuts}<span>План визита</span></div>
    <div aria-live="polite">
      <p id="date"></p><h3 id="range"></h3>
      <ol id="details"></ol><button id="switchPair" type="button" hidden></button>
      <div id="joint"></div>
      <div class="sum"><span>Итого</span><strong id="total"></strong></div>
    </div>
    <p class="fine">${ask}</p>

${sample?'':`<a class="button" id="email" href="mailto:${esc(d.email)}">Написать в барбершоп ${icon('arrow',18)}</a>`}
    <button class="button" type="button" id="download">Скачать план ${icon('save',20)}</button>
    <div class="ticket-actions"><button type="button" id="calendar">Для календаря</button><button type="button" id="reset">Сбросить</button></div>
    <p role="status" id="feedback"></p><textarea id="manual" hidden readonly aria-label="Текст плана"></textarea>
   </div>
  </aside>
 </div>
 <noscript>Для подбора времени включите JavaScript.</noscript>
</div>
</section>
<section id="team" class="wrap block">
 <div class="section-top"><h2>Наши барберы</h2><p>${sample?'Имена и портреты в демо вымышлены.':'Каждый барбер выполняет все услуги из прайса.'}</p></div>
 <div class="roster">${people.map(p=>`<article>
   <img src="${image(p.id)}" width="420" height="420" loading="lazy" alt="${esc(p.name)}">
   <div><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>
   <div class="week" aria-label="Рабочие дни">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((day,i)=>`<span ${p.days.includes(String(i+1))?'class="on"':'class="off"'} aria-label="${day} ${p.days.includes(String(i+1))?'рабочий день':'выходной'}">${day}</span>`).join('')}</div>
   <a href="#visit" data-person="${p.id}" aria-label="Выбрать барбера ${esc(p.name)}">Выбрать ${icon('arrow',16)}</a></div>
 </article>`).join('')}</div>
</section>
<section class="wrap block faq" id="faq"><h2>Вопросы</h2>
 <div>${[
  ['Можно прийти одному?','Нажмите «Один» в разделе «Ваш визит». Если решите прийти с другом, переключитесь на «Вдвоём» и выберите услуги для второго гостя.'],
  ['Как выбрать время на двоих?','Подберите услуги каждому. Можно указать любимых барберов или оставить выбор сайту. Покажем время, когда оба мастера смогут начать вместе и закончить до перерыва или конца смены.'],
  ['Если один закончит раньше?','В плане видно, когда освободится каждый. Например, при стрижках на 30 и 45 минут первый гость закончит на 15 минут раньше, а весь визит займёт 45 минут.'],
  ['Это уже запись?',sample?'Это демонстрация. Сохраните пример плана в текстовый файл или календарь. Настоящая запись не создаётся.':'Сайт показывает рабочие часы. Занятость в других календарях он не видит. '+d.terms]
 ].map(([q,a])=>`<details><summary>${esc(q)}${icon('plus',26)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</section>
</main>
<footer id="contacts"><div class="wrap">
 <div class="footer-head">${brand}<p>${esc(d.city)}<br>${sample?'Демонстрационный сайт':esc(d.address)}</p>
 ${sample?`<a class="button" href="#visit">Подобрать время ${icon('arrow')}</a>`:`<div><a href="tel:${phone}">${esc(d.phone)}</a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div>`}</div>
 <div class="bottom"><span>${sample?'Демо · контакты и бронирование отключены':esc(d.company)}</span>

${sample?'':`<a href="/s/${slug}/privacy">Политика обработки данных</a>`}
 <a href="${demo?root:'https://belin.su'}">${demo?'О шаблоне «Дубль»':'BELIN'} ↗</a></div>
</div></footer>
</body></html>
`;
}
