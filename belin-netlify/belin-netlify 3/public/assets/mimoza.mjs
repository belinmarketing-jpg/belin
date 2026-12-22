import {escapeHTML as esc} from './storefront.mjs';

const root='/templates/mimoza/';
const groups=[
  ['hair','Волосы','Стилисты',[
    ['cut','Стрижка и укладка',2800,75,'Подберём форму, вымоем волосы и покажем, как повторить укладку дома.'],
    ['style','Укладка',1900,45,'Мягкие волны или гладкая укладка на брашинг с мытьём головы.'],
    ['care','Уход и укладка',3200,90,'Подберём уход по состоянию волос и закончим лёгкой укладкой.']
  ],[['anna','Анна','12356','09:00-13:00, 14:00-18:00'],['maria','Мария','234567','11:00-15:00, 16:00-20:00']]],
  ['nails','Маникюр','Мастера маникюра',[
    ['natural','Маникюр без покрытия',1600,60,'Придадим ногтям форму, обработаем кутикулу и нанесём масло.'],
    ['gel','Маникюр с гель-лаком',2500,105,'Обработка ногтей и кутикулы, выравнивание и однотонное покрытие.'],
    ['renew','Снятие и новое покрытие',2900,120,'Снимем прежний гель-лак, сделаем маникюр и нанесём выбранный оттенок.']
  ],[['liza','Елизавета','12346','09:00-14:00, 15:00-18:00'],['vika','Виктория','23457','10:00-15:00, 16:00-20:00']]],
  ['brows','Брови','Бровисты',[
    ['shape','Коррекция формы',1300,30,'Согласуем контур и аккуратно уберём лишние волоски.'],
    ['tint','Коррекция и окрашивание',1800,45,'Подберём оттенок, оформим брови и уложим их прозрачным гелем.'],
    ['lift','Ламинирование бровей',2400,60,'Согласуем направление волосков, выполним укладку и коррекцию.']
  ],[['vera','Вера','124567','09:00-13:00, 14:00-18:00'],['rita','Маргарита','12345','11:00-15:00, 16:00-20:00']]]
];
const photos=[['cover','Главный экран'],['salon','Интерьер']];
export const defaults={
  company:'Мимоза',city:'Челябинск',address:'',email:'',phone:'',operatorName:'',privacyText:'',offset:5,
  headline:'Время',line:'для себя',intro:'Стрижка, маникюр и брови за один визит. Подберём время у мастеров без пауз между процедурами.',
  about:'Утром здесь пахнет кофе, к вечеру солнце ложится на зеркала. Скажите, если хочется провести время в тишине или нужно закончить к определённому часу. Мы учтём это, когда будем планировать визит.',
  terms:'Итоговую стоимость и время подтвердит администратор. Дополнительные услуги обсуждаем до начала работы.',
  hours:'Ежедневно с 9:00 до 20:00',primary:'#582e34',paper:'#fcf8f2',ink:'#30221f',
  seoTitle:'Мимоза — салон красоты в Челябинске. Волосы, маникюр и брови',
  seoDescription:'Выберите процедуры и мастеров. Посмотрите подходящее время, общую стоимость, длительность и время окончания визита.'
};
const limits={company:26,city:46,address:170,email:160,phone:36,operatorName:300,privacyText:25000,
  headline:24,line:24,intro:240,about:620,terms:370,hours:88,seoTitle:180,seoDescription:460};
const numeric=[['offset','Часовой пояс',-12,14]];
for(const [id,title,,services,people] of groups){
  photos.push([id,title]);
  for(const [key,name,price,mins,description] of services){
    Object.assign(defaults,{[key+'Name']:name,[key+'Price']:price,[key+'Min']:mins,[key+'Text']:description});
    limits[key+'Name']=60;limits[key+'Text']=220;
    numeric.push([key+'Price',name+' · стоимость',1,250000],[key+'Min',name+' · минуты',15,360]);
  }
  for(const [key,name,days,times] of people){
    photos.push([key,'Портрет · '+name]);
    Object.assign(defaults,{[key+'Name']:name,[key+'Days']:days,[key+'Times']:times});
    limits[key+'Name']=40;limits[key+'Days']=7;limits[key+'Times']=150;
  }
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
  for(const key of ['primary','ink','paper']){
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
  for(const [,,,services,people] of groups){
    for(const [key,name] of services)if(d[key+'Min']%15)throw Error(name+' · время указывается с шагом в 15 минут');
    for(const [key] of people){
      const days=d[key+'Days'];
      if(!/^[1-7]+$/.test(days)||new Set(days).size!==days.length)throw Error('Дни работы — цифры от 1 до 7 без повторов');
      intervals(d[key+'Times']);
    }
  }
  return d;
}
export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику');
  if(!/^[a-zа-яё\d._+-]+@[a-zа-яё\d.-]+\.[a-zа-яё\d.-]+$/i.test(d.email)||!/^\+?[\d ()-]+$/.test(d.phone)||!/^\d{10,15}$/.test(d.phone.replace(/\D/g,''))||!d.address)throw Error('Укажите адрес, телефон и электронную почту салона');
  if(Object.keys(limits).some(k=>!d[k]))throw Error('Заполните названия, описания и настройки поиска');
  for(const [,,,services,people] of groups){
    for(const [service] of services){
      if(!people.some(([key])=>intervals(d[key+'Times']).some(([a,b])=>b-a>=d[service+'Min'])))throw Error('В графике нет времени для услуги «'+d[service+'Name']+'»');
    }
  }
  return d;
}
export function editorFields(page,field){
  const block=(title,body)=>`<div class="group"><h2>${esc(title)}</h2>${body}</div>`;
  if(page==='home')return block('Салон',field('Название','company')+field('Город','city')+field('Первая строка','headline')+field('Вторая строка','line')+
    field('Вступление','intro','textarea')+field('О салоне','about','textarea')+field('Условия визита','terms','textarea'));
  if(page==='services')return block('Правила подбора',field('Смещение от UTC в часах','offset','number')+
    '<p class="hint">Время процедуры кратно 15 минутам. В днях укажите цифры от 1 (понедельник) до 7 (воскресенье). Разделяйте рабочие интервалы запятой, например 09:00-13:00, 14:00-18:00. Планировщик проверяет график на неделю вперёд. Занятость в других календарях не учитывается.</p>')+
    groups.map(([,title,,services,people])=>
      services.map(([key,name])=>block(title+' · '+name,field('Название услуги',key+'Name')+field('Состав услуги',key+'Text','textarea')+field('Цена, ₽',key+'Price','number')+field('Длительность, мин',key+'Min','number'))).join('')+
      people.map(([key],i)=>block(title+' · мастер '+(i+1),field('Имя',key+'Name')+field('Рабочие дни',key+'Days')+field('Рабочие интервалы',key+'Times')+field('Портрет, ссылка HTTPS',key+'Image','url'))).join('')).join('');
  if(page==='design')return block('Цвета',field('Акцент','primary','color')+field('Фон','paper','color')+field('Текст','ink','color'))+
    block('Изображения','<p class="hint">Прямые ссылки HTTPS. Загрузите портреты в разделе услуг. Пустое поле оставляет демонстрационное изображение.</p>'+photos.filter(([id])=>['cover','salon','hair','nails','brows'].includes(id)).map(([id,title])=>field(title,id+'Image','url')).join(''));
  if(page==='contacts')return block('Контакты',field('Адрес','address')+field('График работы','hours')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">План визита можно отправить по почте. Запись подтверждает администратор.</p>';
}
export function menuData(d){
  return groups.map(([id,title,role,services,people])=>({
    id,title,role,services:services.map(([key])=>({id:key,name:d[key+'Name'],price:d[key+'Price'],min:d[key+'Min'],text:d[key+'Text']})),
    people:people.map(([key])=>({id:key,name:d[key+'Name'],days:d[key+'Days'],shifts:intervals(d[key+'Times']),img:d[key+'Image']||root+'media/'+key+'.webp'}))
  }));
}
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const icon=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{
  arrow:'M4 20 20 4M5 4h15v15',right:'M2 12h20m-7-7 7 7-7 7',left:'M22 12H2l7-7m0 14-7-7',down:'M12 2v20l-7-7m14 0-7 7',
  menu:'M1 8h22M1 16h22',cross:'m5 5 14 14m0-14L5 19',plus:'M4 12h16M12 4v16',check:'m4 12 5 5L20 6'
}[name]}"/></svg>`;
const flower=`<svg aria-hidden="true" viewBox="0 0 64 64" stroke="currentColor" stroke-width="1.7" fill="none">${Array.from({length:10},(_,i)=>`<ellipse cx="32" cy="18.2" rx="6.1" ry="15" transform="rotate(${36*i} 32 32)"/>`).join('')}</svg>`;
export function render(input,{slug='',demo=false,preview=false}={}){
  const d=normalizeContent(input),sample=demo||preview;
  if(!sample&&!/^mimoza-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const menu=menuData(d);
  const config={menu,sample,company:d.company,offset:d.offset};
  const image=id=>esc(d[id+'Image']||root+'media/'+id+'.webp');
  const logo=`<a class="brand" href="#top" aria-label="${esc(d.company)} · Наверх">${flower}<span>${esc(d.company)}</span></a>`;
  const note=preview?'Предпросмотр · запись отключена':'Демо · цены и расписание для примера';
  const phone='tel:'+d.phone.replace(/[^\d+]/g,'');
  const action=`<button type="button" class="button" data-plan>Спланировать визит ${icon('arrow',18)}</button>`;
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}${sample?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.primary}"><link rel="icon" href="${root}mark.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/italic-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<style>:root{--accent:${d.primary};--paper:${d.paper};--ink:${d.ink}}</style>
<script type="application/json" id="settings">${JSON.stringify(config).replaceAll('<','\\u003c')}</script>
<script defer src="${root}site.js"></script></head>
<body id="top">
<header class="wrap bar">
  ${logo}
  <nav id="nav" aria-label="Разделы сайта"><a href="#services">Услуги</a><a href="#team">Мастера</a><a href="#studio">О салоне</a><a href="#faq">Вопросы</a><a href="#contacts">Контакты</a></nav>
  <button type="button" class="open" data-plan>Подобрать время ${icon('arrow',16)}</button>
  <button type="button" class="toggle" aria-expanded="false" aria-label="Меню" aria-controls="nav">${icon('menu',26)}${icon('cross',26)}</button>
</header>
<main>
<section class="hero">
  <picture>${d.coverImage?'':`<source media="(max-width: 700px)" srcset="${root}media/cover-s.webp">`}<img src="${image('cover')}" width="1672" height="941" alt="" fetchpriority="high"></picture>
  <div class="wrap intro">
    <p class="label">Салон красоты <span></span> ${esc(d.city)}</p>
    <h1>${esc(d.headline)} <em>${esc(d.line)}</em></h1>
    <p class="lead">${esc(d.intro)}</p>
    ${action}
  </div>
  <a class="scroll" aria-label="К услугам" href="#services">${icon('down',26)}</a>
</section>
<section class="wrap section" id="services">
  <div class="heading"><h2>Услуги <em>и цены</em></h2>${sample?`<small>${note}</small>`:`<small>${esc(d.hours)}</small>`}</div>
  <div class="collection">${menu.map(({id,title,services})=>`<div class="category">
    <button class="cover" type="button" data-plan="${id}" aria-label="Выбрать услуги · ${title}"><img width="680" height="680" src="${image(id)}" alt="${title}" loading="lazy"><span>${icon('arrow',24)}</span></button>
    <h3>${title}</h3>
    ${services.map(s=>`<button class="service" type="button" data-plan="${id}" data-service="${s.id}"><span>${esc(s.name)}</span><b>${rub(s.price)}</b>${icon('plus',18)}</button>`).join('')}
  </div>`).join('')}</div>
  <div class="service-end"><p>${esc(d.terms)}</p>${action}</div>
</section>
<section class="team" id="team"><div class="wrap section">
  <div class="heading"><h2>Наши <em>мастера</em></h2><small>${sample?'Демонстрационные профили':'Выберите мастера для визита'}</small></div>
  <div class="people">${menu.map(({id,role,people})=>`<div class="pair"><h3>${role}</h3><div>${people.map(p=>`<button type="button" aria-label="Выбрать мастера · ${esc(p.name)}" data-plan="${id}" data-person="${p.id}"><img src="${esc(p.img)}" width="392" height="392" alt="" loading="lazy"><span>${esc(p.name)} ${icon('arrow',14)}</span></button>`).join('')}</div></div>`).join('')}</div>
</div></section>
<section class="studio" id="studio">
  <img loading="lazy" width="1152" height="768" src="${image('salon')}" alt="Место стилиста в салоне">
  <div>${flower}<h2>В ритме <em>салона</em></h2><p>${esc(d.about)}</p>${action}</div>
</section>
<section class="wrap section faq" id="faq"><h2>До <em>визита</em></h2><div>
  ${[['Как пройти несколько процедур подряд?','Выберите по одной услуге в нужных разделах. Мы проверим графики мастеров и подберём порядок, при котором следующая процедура начнётся сразу после предыдущей.'],
     ['Можно ли выбрать конкретного мастера?','Да, для каждого направления отдельно. Если вам важнее время начала, оставьте вариант «Любой мастер».'],
     ['Почему на выбранный день нет времени?','У мастеров может быть выходной или перерыв. Попробуйте соседнюю дату, смените мастера или оставьте одну процедуру на следующий визит.'],
     ['Когда визит подтверждён?',sample?'Это демоверсия. Выбор времени и сохранение плана не создают запись.':'Отправьте план по электронной почте или позвоните в салон. Администратор проверит занятость мастеров и подтвердит ваш визит.']].map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}
</div></section>
</main>
<footer id="contacts"><div class="wrap">
  <div class="end">${logo}<div><b>${esc(d.city)}</b><p>${sample?'Демонстрационный салон':esc(d.address)}</p></div><div><b>График</b><p>${esc(d.hours)}</p></div>
    ${sample?action:`<div><a href="${phone}">${esc(d.phone)}</a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div>`}</div>
  <div class="fine">${sample?`<span>${note}. Заявки не отправляются.</span>${demo?'<a href="/templates/mimoza/">О шаблоне и запуске сайта ↗</a>':''}`:`<span>${esc(d.operatorName)}</span><a href="/s/${slug}/privacy">Политика обработки данных</a>`}<a href="#top">Наверх ↑</a></div>
</div></footer>
<dialog id="visit" aria-labelledby="step-title">
  <div class="panel">
    <div class="panel-head"><div class="row"><button id="back" type="button" aria-label="Назад">${icon('left')}</button>
      <span class="label" id="number"></span><button type="button" aria-label="Закрыть" id="close">${icon('cross',24)}</button></div><div class="progress"><div></div></div></div>
    <div class="body">
      <h2 tabindex="-1" id="step-title">Услуги</h2>
      <div id="step0">
        <p>Выберите по одной процедуре в нужных разделах. Нажмите повторно, чтобы убрать услугу.</p>
        <div class="tabs">${menu.map(g=>`<button type="button" data-tab="${g.id}">${g.title}<i>${icon('check',15)}</i></button>`).join('')}</div>
        ${menu.map(g=>`<div data-choices="${g.id}">${g.services.map(s=>`<button type="button" class="pick" data-pick="${s.id}" aria-pressed="false"><span><strong>${esc(s.name)}</strong><small>${esc(s.text)}</small><b>${rub(s.price)} · ${s.min} мин</b></span><i>${icon('plus')}${icon('check')}</i></button>`).join('')}</div>`).join('')}
      </div>
      <div id="step1" hidden><p>Выберите мастера или оставьте любой подходящий вариант.</p>
        ${menu.map(g=>`<fieldset data-staff="${g.id}"><legend>${g.title}</legend><div class="staff"><button data-master="" type="button">${flower}<span>Любой мастер</span></button>${g.people.map(p=>`<button type="button" data-master="${p.id}"><img width="68" height="68" src="${esc(p.img)}" alt=""><span>${esc(p.name)}</span></button>`).join('')}</div></fieldset>`).join('')}
      </div>
      <div id="step2" hidden>
        <p>${sample?'Показываем пример графика. Запись не создаётся.':'Рабочие часы мастеров. Свободное время подтвердит администратор.'}</p>
        <div id="days"></div><h3 id="date"></h3><div id="slots"></div><p id="empty" role="status"></p>
        <button id="flexible" type="button" hidden>Подобрать другого мастера</button>
      </div>
      <div id="step3" hidden>
        <p id="when"></p><ol id="timeline"></ol>
        <p class="terms">${sample?'Это пример визита. Время и услуги не забронированы.':esc(d.terms)}</p>${sample?'':`
        <a id="email" class="button" href="mailto:${esc(d.email)}">Отправить в салон ${icon('arrow',17)}</a>`}
        <button class="button outline" id="calendar" type="button">Скачать для календаря (.ics)</button>
        <button type="button" id="reset">Собрать заново</button>
        <p id="notice" role="status"></p><textarea id="manual" hidden readonly aria-label="План визита"></textarea>
      </div>
    </div>
    <div class="panel-foot"><div class="row" aria-live="polite"><span id="duration"></span><strong id="total"></strong></div>
      <button type="button" class="button" id="next"><span>Выбрать мастера</span>${icon('right',22)}</button>
      ${sample?`<small>${note}</small>`:''}</div>
  </div>
</dialog>
</body></html>
`;
}
