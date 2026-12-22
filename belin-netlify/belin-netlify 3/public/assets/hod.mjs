import {escapeHTML as esc} from './storefront.mjs';

// Each billable operation exists once, even when it also belongs to maintenance.
const work = [
  ['oil','Масло и масляный фильтр',1200,4200,40,'Замена моторного масла и масляного фильтра. В расходниках учтены масло, фильтр и уплотнение.'],
  ['filters','Воздушный и салонный фильтры',700,1600,20,'Снимаем старые фильтры, очищаем посадочные места и устанавливаем два новых фильтра.'],
  ['pads','Передние колодки',2200,4800,60,'Проверяем состояние дисков и направляющих, меняем колодки на передней оси. Диски и их замена в расчёт не входят.'],
  ['chassis','Проверка подвески',1400,0,30,'На подъёмнике проверяем люфты, состояние сайлентблоков, пыльников и амортизаторов. Обсуждаем, что требует внимания.'],
  ['scan','Компьютерная диагностика',1700,0,45,'Считываем коды ошибок, сверяем показания датчиков и разбираем результаты. Углублённый поиск неисправности согласуем отдельно.']
];
const packs = [
  ['regular','Плановое ТО','filter',['oil','filters','chassis'],'Заменим масло и три фильтра, проверим подвеску. Расходники подберём по модели и двигателю.'],
  ['brakes','Тормоза','brake',['pads'],'Замена передних тормозных колодок с осмотром дисков и направляющих.'],
  ['gear','Подвеска','strut',['chassis'],'Осмотр ходовой на подъёмнике. Проверим узлы, которые могут давать стук на неровностях.'],
  ['electro','Диагностика','scanner',['scan'],'Проверка электронных блоков сканером. Объясним, что означают коды ошибок и что проверить дальше.']
];
const cars=[['sport','Легковой',100],['cross','Кроссовер',120],['suv','Внедорожник',140]];
const images=[...cars,...packs.map(([id,label,art])=>[art,label]),['shop','Мастерская']];
export const defaults={
  company:'Ход',city:'Челябинск',address:'',phone:'',email:'',operatorName:'',privacyText:'',
  headline:'Машина',line:'в порядке',intro:'Ремонт и обслуживание автомобилей в Челябинске. Выберите работы и узнайте стоимость и время визита.',
  about:'Перед началом сверяем список работ и согласуем цену. Если на подъёмнике замечаем другую проблему, показываем её и обсуждаем варианты с вами.',
  primary:'#ed301f',ink:'#16171a',paper:'#f8f8f6',
  start:9,close:20,offset:5,
  seoTitle:'Ход — автосервис в Челябинске. Расчёт стоимости и времени',
  seoDescription:'Плановое ТО, замена колодок, проверка подвески и компьютерная диагностика. Составьте план визита с ценами на работы и запчасти.',
};
const texts={company:26,city:48,address:160,phone:40,email:150,operatorName:300,privacyText:25000,
  headline:30,line:30,intro:280,about:510,seoTitle:180,seoDescription:460};
const numeric=[['start','Открытие, час',0,22],['close','Закрытие, час',1,24],['offset','Часовой пояс, смещение от UTC',-12,14]];
for(const [id,title,rate] of cars){
  defaults[id+'Rate']=rate;
  numeric.push([id+'Rate',title+' · цена в % от базовой',10,500]);
}
for(const [id,label,price,parts,min,note] of work){
  for(const [suffix,caption,n,low,high] of [['Work','Работа, ₽',price,1,1000000],['Parts','Запчасти, ₽',parts,0,1000000],['Min','Длительность, мин',min,5,720]]){
    defaults[id+suffix]=n;
    numeric.push([id+suffix,label+' · '+caption,low,high]);
  }
  defaults[id+'Label']=label;texts[id+'Label']=70;
  defaults[id+'Note']=note;texts[id+'Note']=410;
}
for(const [id,title,,,text] of packs){
  defaults[id+'Title']=title;texts[id+'Title']=44;
  defaults[id+'Text']=text;texts[id+'Text']=340;
}
for(const [key] of images)defaults[key+'Image']='';

export function normalizeContent(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Проверьте формат настроек сайта');
  const d={...defaults};
  for(const [k,max] of Object.entries(texts)){
    if(!Object.hasOwn(input,k))continue;
    if(typeof input[k]!=='string'||input[k].length>max)throw Error('Поле '+k+' должно содержать до '+max+' знаков');
    d[k]=input[k].trim();
  }
  for(const k of ['primary','ink','paper']){
    if(!Object.hasOwn(input,k))continue;
    if(typeof input[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(input[k]))throw Error('Выберите цвет из палитры');
    d[k]=input[k];
  }
  for(const [k,label,low,high] of numeric){
    if(!Object.hasOwn(input,k))continue;
    const val=input[k];
    if(!Number.isSafeInteger(val)||val<low||val>high)throw Error(label+' — целое число от '+low+' до '+high);
    d[k]=val;
  }
  for(const [id] of images){
    const k=id+'Image';
    if(!Object.hasOwn(input,k)||input[k]==='')continue;
    try{
      const value=input[k];
      if(typeof value!=='string'||value.length>2048||/[\s\\]/.test(value))throw Error();
      const url=new URL(value);
      if(url.protocol!=='https:'||url.password||url.username)throw Error();
      d[k]=url.href;
    }catch{throw Error('Нужна прямая ссылка HTTPS на изображение')}
  }
  return d;
}
export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику');
  if(!/^[a-zа-яё\d._+-]+@[a-zа-яё\d.-]+\.[a-zа-яё]{2,}$/i.test(d.email)||!/^\+?[\d ()-]+$/.test(d.phone)||!/^(\d{10,15})$/.test(d.phone.replace(/\D/g,''))||!d.address)throw Error('Укажите телефон, адрес сервиса и почту');
  if(Object.keys(texts).some(k=>!d[k]))throw Error('Заполните названия, описания и настройки поиска');
  if((d.close-d.start)*60<Math.max(...packs.map(([,,,jobs])=>jobs.reduce((sum,key)=>sum+d[key+'Min'],0))))throw Error('Время работы сервиса короче одной из услуг');
  return d;
}
const group=(label,content)=>'<div class="group"><h2>'+esc(label)+'</h2>'+content+'</div>';
export function editorFields(page,field){
  if(page==='home')return field('Название сервиса','company')+field('Город','city')+field('Первая строка','headline')+field('Вторая строка','line')+field('Описание','intro','textarea')+field('О работе сервиса','about','textarea');
  if(page==='services')return group('Класс автомобиля', '<p class="hint">100% означает базовую цену. Процент применяется к работам и запчастям.</p>'+cars.map(([key,label])=>field(label+', %',key+'Rate','number')).join(''))+
    work.map(([id,name])=>group(name,field('Название работы',id+'Label')+field('Что входит',id+'Note','textarea')+field('Работа, ₽',id+'Work','number')+field('Запчасти, ₽',id+'Parts','number')+field('Длительность, мин',id+'Min','number'))).join('')+
    packs.map(([id,name])=>group('Карточка · '+name,field('Заголовок',id+'Title')+field('Описание',id+'Text','textarea'))).join('');
  if(page==='design')return group('Цвета',field('Акцент','primary','color')+field('Текст','ink','color')+field('Фон','paper','color'))+
    group('Изображения','<p class="hint">Ссылки HTTPS. Для машин и деталей лучше использовать изображения с прозрачным фоном. Пустое поле оставляет исходную иллюстрацию.</p>'+images.map(([id,title])=>field(title,id+'Image','url')).join(''));
  if(page==='contacts')return group('Связь',field('Адрес мастерской','address')+field('Телефон','phone')+field('Почта','email'))+
    group('Ежедневный график',numeric.slice(0,3).map(([k,label])=>field(label,k,'number')).join(''))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Клиент может позвонить или передать план через почтовую программу. Время подтверждает мастер. Автоматической брони нет.</p>';
}
export function priceBook(d){
  return cars.map(([id,label])=>{
    const rate=d[id+'Rate'];
    const price=n=>Math.round(n*rate/100);
    const jobs=Object.fromEntries(work.map(([key])=>[key,{title:d[key+'Label'],labour:price(d[key+'Work']),parts:price(d[key+'Parts']),minutes:d[key+'Min']}]));
    return {id,label,jobs};
  });
}
const dir='/templates/hod/';
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const hour=n=>String(n).padStart(2,'0')+':00';
const icon=(key,s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{
  right:'M3 12h17m-7-7 7 7-7 7',left:'M21 12H4m7-7-7 7 7 7',arrow:'M5 19 19 5M6 5h13v13',down:'M12 3v17m-7-7 7 7 7-7',
  plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19 19 5',tick:'m4 12 5 5L20 6',
  pin:'M19.2 10c0 5-7.2 11.4-7.2 11.4S4.8 15 4.8 10a7.2 7.2 0 0 1 14.4 0M14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0',
  menu:'M2 7h20M2 16h20',download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2'
}[key]}"/></svg>`;
const flag=`<svg aria-hidden="true" viewBox="0 0 56 34" fill="currentColor"><path d="M0 34 15 0h12L12 34zm18 0L33 0h12L30 34zM42 20l5-11h9l-5 11z"/></svg>`;
export function render(input,{slug='',demo=false,preview=false}={}){
  const d=normalizeContent(input),sample=demo||preview;
  if(!sample&&!/^hod-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const book=priceBook(d);
  const sum=keys=>rub(keys.reduce((n,k)=>n+book[0].jobs[k].labour+book[0].jobs[k].parts,0));
  const image=(id,alt,w,h,attrs='')=>`<img width="${w}" height="${h}" src="${esc(d[id+'Image']||dir+'media/'+id+'.webp')}" alt="${esc(alt)}" ${attrs}>`;
  const logo=`<a class="brand" href="#top" aria-label="${esc(d.company)} · Начало">${flag}<span>${esc(d.company)}</span></a>`;
  const note=preview?'Предпросмотр · запись отключена':'Демо · цены для примера';
  const config={book,begin:d.start,close:d.close,offset:d.offset,regular:packs[0][3],company:d.company,sample};
  const phone='tel:'+d.phone.replace(/[^\d+]/g,'');
  const option=(id,label,keys,details)=>`<div class="job"><label><input type="checkbox" name="job" value="${id}"><i>${icon('tick',16)}</i>
  <span>${esc(label)}<small data-info="${id}"></small></span><b data-rate="${id}">${sum(keys)}</b></label>
  <details><summary>Что входит</summary><p>${esc(details)}</p></details></div>`;
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}${sample?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.paper}"><link rel="icon" href="${dir}mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${dir}style.css">
<style>:root{--ink:${d.ink};--red:${d.primary};--paper:${d.paper}}</style>
<script type="application/json" id="settings">${JSON.stringify(config).replaceAll('<','\\u003c')}</script>
<script defer src="${dir}site.js"></script></head>
<body id="top">
<header><div class="wrap bar">
  ${logo}
  <nav aria-label="Разделы" id="nav"><a href="#services">Услуги</a><a href="#plan">Расчёт</a><a href="#team">О сервисе</a><a href="#faq">Вопросы</a><a href="#contacts">Контакты</a></nav>
  <a class="city" href="#contacts">${icon('pin',19)}${esc(d.city)}</a>
  <a class="dark action" href="${sample?'#plan':phone}">${sample?'Выбрать время':esc(d.phone)}${icon('arrow',18)}</a>
  <button class="toggle" type="button" aria-controls="nav" aria-label="Меню" aria-expanded="false">${icon('menu')}${icon('close')}</button>
</div></header>
<main>
<section class="hero">
<div class="wrap intro">
  <div class="pitch">
    <p class="kicker"><i></i> Независимый автосервис</p>
    <h1><span>${esc(d.headline)}</span> <span>${esc(d.line)}<i></i></span></h1>
    <p class="lead">${esc(d.intro)}</p>
    <div class="actions"><a class="action" href="#plan">Рассчитать стоимость ${icon('arrow')}</a><a class="more" href="#services">Услуги ${icon('down',18)}</a></div>
  </div>
  <div class="garage" role="group" aria-label="Выберите класс автомобиля">
    <div class="stripes" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="cars">${cars.map(([key,label],i)=>image(key,label,1672,i===0?836:941,
     `data-car="${i}" ${i?'hidden fetchpriority="low"':'fetchpriority="high"'} ${d[key+'Image']?'':`srcset="${dir}media/${key}-s.webp 824w, ${dir}media/${key}.webp 1672w" sizes="(max-width:760px) 96vw, 55vw"`}`)).join('')}</div>
    <div class="changer">
      <button type="button" data-shift="-1" aria-label="Предыдущий класс">${icon('left')}</button>
      <span aria-live="polite" aria-atomic="true"><small id="count">01 / 03</small><b id="model">${cars[0][1]}</b></span>
      <button type="button" data-shift="1" aria-label="Следующий класс">${icon('right')}</button>
    </div>
  </div>
</div>
</section>
<section class="wrap services" id="services">
  <div class="heading"><h2>Услуги</h2><p class="sub">${sample?note:'Предварительная стоимость'}</p></div>
  <div class="tiles">${packs.map(([id,,art,keys])=>`<button class="tile" data-tile="${id}" aria-haspopup="dialog">
    <span>${esc(d[id+'Title'])}</span><small data-price="${id}">${sum(keys)}</small>
    ${image(art,'',470,470,'loading="lazy"')}<i>${icon('arrow',20)}</i>
  </button>`).join('')}</div>
</section>
<section class="wrap plan" id="plan">
  <p class="kicker"><i></i> Калькулятор</p>
  <h2>План визита</h2>
  <div class="split">
    <div class="choices">
      <fieldset><legend><em>01</em> Автомобиль</legend>
        <div class="types">${cars.map(([id,label],i)=>`<label><input type="radio" name="car" value="${i}" ${!i?'checked':''}><span>${label}</span></label>`).join('')}</div>
      </fieldset>
      <fieldset><legend><em>02</em> Что сделать</legend>
        ${option('regular',d.regularTitle,packs[0][3],d.regularText)}
        ${work.map(([id])=>option(id,d[id+'Label'],[id],d[id+'Note'])).join('')}
        <label class="supplies"><input type="checkbox" id="own"><i>${icon('tick',16)}</i>Приеду со своими запчастями</label>
      </fieldset>
      <fieldset id="visit"><legend><em>03</em> Когда удобно</legend>
        <div class="dates"><label>День<select id="day"></select></label><label>Начало<select id="time"></select></label></div>
        <p id="hint" role="status">Время ориентировочное. Запись подтверждает мастер.</p>
      </fieldset>
    </div>
    <aside id="bill" aria-label="Итог визита">
      <div class="ticket-head">${flag}<strong>Ваш расчёт</strong><small id="bill-class"></small></div>
      <div id="rows"></div>
      <dl><div><dt>Работа</dt><dd id="labour">—</dd></div><div><dt>Запчасти</dt><dd id="parts">—</dd></div><div><dt>Время в сервисе</dt><dd id="duration">—</dd></div><div id="window" hidden><dt>Желаемый визит</dt><dd id="range"></dd></div></dl>
      <div class="total" aria-live="polite" aria-atomic="true"><span>Итого</span><strong id="total">—</strong></div>
      <p class="conditions">Предварительно. ${sample?'Демонстрационные цены. Записи в сервис нет.':'Уточним цену по модели, двигателю и выбранным запчастям. Дождитесь подтверждения времени.'}</p>${sample?'':`
      <a class="action" id="send" href="mailto:${esc(d.email)}" hidden>Обсудить с мастером ${icon('arrow')}</a>`}
      <button class="action" id="save" type="button" disabled>Скачать расчёт ${icon('download',20)}</button>
      <div class="extras"><button id="copy" type="button" disabled>Скопировать</button><button type="button" id="clear" disabled>Сбросить</button></div>
      <p role="status" id="notice"></p><textarea id="manual" hidden readonly aria-label="Текст расчёта"></textarea>
    </aside>
  </div>
  <a class="mini" href="#bill" hidden><span>К расчёту ${icon('down',18)}</span><b></b></a>
</section>
<section class="team" id="team"><div class="wrap workshop">
  ${image('shop','Мастер осматривает тормозной узел автомобиля на подъёмнике',1320,825,'loading="lazy"')}
  <div><p class="kicker"><i></i> О сервисе</p><h2>От приёмки<br>до ключей</h2>
    <p>${esc(d.about)}</p><ol>
    <li>Записываем, что вас беспокоит и когда проявляется проблема.</li>
    <li>Отдельно считаем работу и запчасти. Перед заменой уточняем цену и срок.</li>
    <li>При выдаче показываем снятые детали и объясняем, за чем следить дальше.</li>
    </ol></div>
</div></section>
<section class="wrap faq" id="faq"><h2>Вопросы</h2><div>
  ${[['Как узнать точную цену?','Выберите класс машины и работы. Сохраните расчёт, добавьте марку, модель, год выпуска и объём двигателя. Мастер уточнит совместимость и стоимость деталей.'],['Можно приехать со своими запчастями?','Да. Включите эту опцию в расчёте, чтобы оставить только стоимость работ. До визита согласуйте с мастером артикулы и количество деталей.'],['Что будет, если выбрать ТО и замену масла вместе?','Калькулятор учитывает каждую работу один раз. При выборе ТО отдельные позиции из комплекта отмечаются как включённые.'],['Что означает выбранное время?',`Это удобный для вас интервал с учётом длительности работ. ${sample?'В демоверсии он сохраняется только в расчёте. Реальное время не бронируется.':'Отправьте план по почте или позвоните. Мастер сверится с расписанием и подтвердит визит.'}`]].map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}
</div></section>
</main>
<footer id="contacts"><div class="wrap">
  <div class="contact">${logo}<div><b>${esc(d.city)}</b><p>${sample?'Демонстрационный автосервис':esc(d.address)}</p></div><div><b>Ежедневно</b><p>${hour(d.start)}–${hour(d.close)}</p></div>
  ${sample?`<a class="action" href="#plan">Собрать план ${icon('arrow')}</a>`:`<div><a href="${phone}">${esc(d.phone)}</a><p><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></p></div>`}</div>
  <div class="fine">${sample?`<p>${note}. Заявки не отправляются.</p>${demo?'<a href="/templates/hod/">О шаблоне и запуске сайта ↗</a>':''}`:`<p>${esc(d.operatorName)}</p><a href="/s/${slug}/privacy">Политика обработки данных</a>`}<a href="#top">Наверх ↑</a></div>
</div></footer>
${packs.map(([id,,art,keys])=>`<dialog id="detail-${id}" aria-labelledby="name-${id}">
  <button class="dismiss" aria-label="Закрыть" type="button">${icon('close')}</button>
  <div class="cover">${image(art,'',470,470,'loading="lazy"')}</div>
  <div class="body"><h3 id="name-${id}">${esc(d[id+'Title'])}</h3>
    <p>${esc(d[id+'Text'])}</p>
    <ul>${keys.map(key=>`<li>${esc(d[key+'Label'])}</li>`).join('')}</ul>
    <div class="meta"><span data-cost="${id}"></span><span data-min="${id}"></span></div>
    <button class="action" data-add="${id==='regular'?id:keys[0]}">Добавить в план ${icon('right')}</button>
  </div>
</dialog>`).join('')}
</body></html>`;
}
