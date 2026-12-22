import {escapeHTML as esc} from './storefront.mjs';

const root='/templates/krug/';
const bands=[
  ['small',13,15,175,275,150,100],['medium',16,17,200,350,200,120],
  ['large',18,19,250,425,250,145],['sport',20,22,300,550,300,170]
];
const tasks=[['lift','Снятие и установка'],['fit','Шиномонтаж'],['balance','Балансировка'],['keep','Хранение за месяц']];
const photos=[['wheel','Колесо на первом экране'],['garage','Работы в мастерской'],['storage','Хранение шин']];
export const defaults={
  company:'Круг',city:'Челябинск',address:'',email:'',phone:'',operatorName:'',privacyText:'',
  headline:'Пора менять',line:'шины',intro:'Узнайте цену замены и балансировки до визита. Второй комплект можно оставить у нас до следующего сезона.',
  hours:'Ежедневно с 9:00 до 21:00',primary:'#ffdb26',paper:'#ffffff',ink:'#161615',
  swapNote:'Оба комплекта уже на дисках. Снимем колёса с автомобиля, установим второй комплект и проверим давление. По желанию отбалансируем колёса.',
  fitNote:'Один комплект дисков на два сезона. Снимем колёса, заменим шины на дисках, отбалансируем и установим обратно.',
  keepNote:'Освободите место в гараже или на балконе. Мы осмотрим каждую шину, подпишем комплект и выдадим квитанцию. Перед следующим визитом предупредите нас, чтобы мы подготовили колёса.',
  extra:'Ремонт проколов, правку дисков и замену вентилей согласуем отдельно после осмотра. Покупка шин в стоимость работ не входит.',
  months:6,runflat:250,diameter:16,
  seoTitle:'Круг — шиномонтаж в Челябинске. Цены на замену и хранение шин',
  seoDescription:'Посчитайте стоимость замены шин или колёс в сборе. Выберите диаметр диска, добавьте балансировку и хранение на нужное число месяцев.'
};
const limits={company:24,city:42,address:180,phone:36,email:160,operatorName:300,privacyText:25000,
  headline:26,line:20,intro:240,hours:85,swapNote:350,fitNote:350,keepNote:450,extra:320,seoTitle:180,seoDescription:460};
const numeric=[['diameter','Диаметр при открытии',13,22],['months','Срок хранения при открытии',1,12],['runflat','Доплата за монтаж RunFlat',0,50000]];
for(const [id,min,max,...prices] of bands){
  tasks.forEach(([key,title],i)=>{
    defaults[id+key]=prices[i];
    numeric.push([id+key,`R${min}–R${max} · ${title}`,1,50000]);
  });
}
for(const [id] of photos)defaults[id+'Image']='';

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
  return d;
}
export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику');
  if(!/^[a-zа-яё\d._+-]+@[a-zа-яё\d.-]+\.[a-zа-яё\d.-]+$/i.test(d.email)||!/^\+?[\d ()-]+$/.test(d.phone)||!/^\d{10,15}$/.test(d.phone.replace(/\D/g,''))||!d.address)throw Error('Укажите адрес, телефон и электронную почту мастерской');
  if(Object.keys(limits).some(k=>!d[k]))throw Error('Заполните названия, описания и настройки поиска');
  return d;
}
export function editorFields(page,field){
  const group=(title,body)=>`<div class="group"><h2>${esc(title)}</h2>${body}</div>`;
  if(page==='home')return group('Мастерская',field('Название','company')+field('Город','city'))+
    group('Первый экран',field('Первая строка','headline')+field('Вторая строка','line')+field('Описание','intro','textarea'));
  if(page==='services')return group('Расчёт',field('Диаметр при открытии, от 13 до 22','diameter','number')+
    field('Срок хранения, от 1 до 12 месяцев','months','number')+field('Доплата за монтаж одной шины RunFlat, ₽','runflat','number'))+
    bands.map(([id,min,max])=>group(`R${min}–R${max} · цены за одно колесо`,tasks.map(([key,title])=>field(title+', ₽',id+key,'number')).join(''))).join('')+
    group('Состав и условия работ',field('Шины без дисков','fitNote','textarea')+field('Колёса в сборе','swapNote','textarea')+field('Сезонное хранение','keepNote','textarea')+field('Что оплачивается отдельно','extra','textarea'));
  if(page==='design')return group('Палитра',field('Фон первого экрана','primary','color')+field('Текст','ink','color')+field('Фон страницы','paper','color'))+
    group('Изображения','<p class="hint">Вставьте прямые ссылки HTTPS или оставьте поля пустыми для исходных изображений. Для колеса подойдёт квадрат с прозрачным фоном.</p>'+photos.map(([id,label])=>field(label,id+'Image','url')).join(''));
  if(page==='contacts')return group('Контакты',field('Адрес','address')+field('График работы','hours')+field('Телефон','phone')+field('Электронная почта','email'))+
    field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+
    '<p class="note">Клиент сможет позвонить или передать расчёт через свою почтовую программу. Время визита подтверждает мастер.</p>';
}
export function priceBook(d){
  return bands.map(([id,min,max])=>({min,max,...Object.fromEntries(tasks.map(([key])=>[key,d[id+key]]))}));
}
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const glyph=(name,size=22)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{
  down:'M5 5l14 14m-13 0h13V6',arrow:'M5 19 19 5M6 5h13v13',next:'M3 12h18l-7 7m7-7-7-7',
  pin:'M19.2 10c0 5-7.2 11.4-7.2 11.4S4.8 15 4.8 10a7.2 7.2 0 0 1 14.4 0M14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
  menu:'M2 8h20M2 16h20',close:'M5 5l14 14M5 19 19 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.8c-1 .4-1 .8-1 1.7M12 17v.1',
  reset:'M4 5v6h6M5 10a8 8 0 1 1 1 7',download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
  check:'m4 12 5 5L20 6',up:'M12 21V3l-7 7m7-7 7 7'
}[name]}"/></svg>`;
const brandMark=`<svg aria-hidden="true" viewBox="0 0 56 48" fill="none" stroke="currentColor" stroke-width="4.3"><g transform="skewX(-13) translate(6 0)"><circle cx="27" cy="24" r="20.5"/><circle cx="27" cy="24" r="13"/><circle cx="27" cy="24" r="5.6"/></g></svg>`;
const seasons=`<svg class="seasons" viewBox="0 0 160 60" fill="none" stroke="currentColor" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="29" cy="30" r="14"/>${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45} 29 30)" d="M29 4v4"/>`).join('')}<path stroke-width="3.7" d="M67 30h25l-8-8m8 8-8 8"/>${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60} 130 30)" d="M130 30V4m-7 5 7 7 7-7"/>`).join('')}</svg>`;
export function render(input,{slug='',demo=false,preview=false}={}){
  const d=normalizeContent(input),sample=demo||preview;
  if(!sample&&!/^krug-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const book=priceBook(d);
  const config={book,company:d.company,runflat:d.runflat,diameter:d.diameter,months:d.months,sample};
  const phone='tel:'+d.phone.replace(/[^\d+]/g,'');
  const brand=`<a href="#top" class="brand" aria-label="${esc(d.company)} · Наверх">${brandMark}<span>${esc(d.company)}</span></a>`;
  const photo=(id,alt,w,h)=>`<img width="${w}" height="${h}" alt="${esc(alt)}" src="${esc(d[id+'Image']||root+'media/'+id+'.webp')}" loading="lazy">`;
  const note=preview?'Предпросмотр · запись отключена':'Демо · цены для примера';
  const fitPrice=b=>b.lift+b.fit+b.balance;
  const count=(id,label,initial)=>`<div class="counter"><button type="button" aria-label="Уменьшить ${label}" data-step="${id}" value="-1">${glyph('minus',18)}</button><output id="${id}" aria-label="${label}">${initial}</output><button type="button" aria-label="Увеличить ${label}" data-step="${id}" value="1">${glyph('plus',18)}</button></div>`;
  const radio=(name,value,label,selected=false,detail='')=>`<label class="choice"><input type="radio" name="${name}" value="${value}"${selected?' checked':''}><span>${label}${detail?`<small>${detail}</small>`:''}</span></label>`;
  const faqs=[
    ['Как узнать диаметр диска?','Найдите размер на боковине шины. В маркировке 205/55 R16 число 16 означает посадочный диаметр в дюймах. Введите маркировку в подсказке рядом с выбором размера.'],
    ['Что выбрать, если второй комплект на дисках?',d.swapNote],
    ['Почему при замене шин включена балансировка?','При монтаже другой шины распределение массы на колесе меняется. В расчёте для шин без дисков балансировка уже учтена. Для колёс в сборе её можно заказать отдельно.'],
    ['За что может понадобиться доплата?',d.extra],
    ['Как забрать комплект с хранения?','Сообщите мастеру номер квитанции и согласуйте день выдачи. Возьмите с собой квитанцию. Если нужно поставить комплект на машину, договоритесь о замене заранее.'],
    ['Как согласовать время визита?',sample?'Это демонстрация. Можно проверить расчёт и скачать его. Запись в мастерскую и отправка заявки отключены.':'Позвоните нам или отправьте расчёт по электронной почте и укажите, когда удобно приехать. Мастер подтвердит цену и предложит время визита.']
  ];
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}${sample?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${sample?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.primary}"><link rel="icon" href="${root}mark.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/unbounded-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<style>:root{--accent:${d.primary};--paper:${d.paper};--ink:${d.ink}}</style>
<script type="application/json" id="settings">${JSON.stringify(config).replaceAll('<','\\u003c')}</script>
<script defer src="${root}site.js"></script></head>
<body id="top">
<header><div class="wrap bar">
  ${brand}
  <nav id="nav" aria-label="Разделы сайта">
    <a href="#calc">Калькулятор</a><a href="#rates">Услуги и цены</a><a href="#storage">Хранение</a><a href="#faq">Вопросы</a>
  </nav>
  <a class="city" href="#contacts">${glyph('pin',19)}${esc(d.city)}</a>
  <a class="contact" href="${sample?'#contacts':phone}">${sample?'Контакты':esc(d.phone)}${glyph('arrow',18)}</a>
  <button type="button" class="toggle" aria-expanded="false" aria-label="Меню" aria-controls="nav">${glyph('menu')}${glyph('close')}</button>
</div></header>
<main>
<section class="hero"><div class="wrap intro">
  <div class="copy">
    <p class="eyebrow"><span class="tracks" aria-hidden="true"></span>Шиномонтаж</p>
    <h1>${esc(d.headline)}<br>${esc(d.line)}${seasons}</h1>
    <p class="lead">${esc(d.intro)}</p>
    <a class="btn primary" href="#calc">Рассчитать стоимость ${glyph('down',22)}</a>
  </div>
  <div class="visual">
    <div class="orbit" aria-hidden="true"></div>
    <picture>${d.wheelImage?'':`<source media="(max-width: 700px)" srcset="${root}media/wheel-s.webp">`}<img src="${esc(d.wheelImage||root+'media/wheel.webp')}" width="1160" height="1160" alt="Шина на легкосплавном диске" fetchpriority="high"></picture>
    <button class="callout" data-help type="button"><span class="target" aria-hidden="true"></span>Где найти размер? ${glyph('arrow',16)}</button>
  </div>
</div></section>

<section class="wrap calc" id="calc">
  <div class="heading"><h2>Сколько стоит замена?</h2>${sample?`<small class="note">${note}</small>`:''}</div>
  <noscript>Для расчёта включите JavaScript или посмотрите <a href="#rates">прайс</a>.</noscript>
  <div class="builder">
    <div class="settings">
      <fieldset class="size"><legend>Диаметр диска</legend>
        <div class="sizes">${Array.from({length:10},(_,i)=>radio('diameter',i+13,'R'+(i+13),d.diameter===i+13)).join('')}</div>
        <button type="button" class="help" data-help>${glyph('help',18)}Определить по маркировке</button>
      </fieldset>
      <fieldset><legend>Что привезёте?</legend>
        <div class="method">${radio('mode','fit','Шины без дисков',true,'Поменять шины на моих дисках')}${radio('mode','swap','Колёса в сборе',false,'Поставить второй комплект колёс')}</div>
      </fieldset>
      <div class="setting"><strong>Количество колёс</strong>${count('qty','количество колёс',4)}</div>
      <div class="setting" id="rubber"><strong>Тип шин</strong><div class="types">${radio('type','regular','Обычные',true)}${radio('type','runflat','RunFlat')}</div></div>
      <label class="setting check"><span><strong>Балансировка</strong><small id="balance-info">Входит в замену шин</small></span><input id="balance" type="checkbox" checked disabled><i></i></label>
      <label class="setting check"><span><strong>Сезонное хранение</strong><small id="keep-info">Посчитаем за каждое колесо</small></span><input id="keep" type="checkbox"><i></i></label>
      <div class="setting" id="period" hidden><span><strong>Срок в месяцах</strong><small>От 1 до 12</small></span>${count('months','срок хранения',d.months)}</div>
    </div>
    <aside id="estimate" aria-label="Расчёт стоимости">
      <div class="slip">
        <div class="item"><h3>Ваш расчёт</h3><button type="button" id="reset" aria-label="Сбросить расчёт" title="Сбросить расчёт">${glyph('reset',21)}</button></div>
        <p id="spec"></p><dl id="items"></dl>
        <div class="item total" aria-live="polite" aria-atomic="true"><b>Итого</b><strong id="total">—</strong></div>
        <small>${sample?'Цены для примера. Расчёт не создаёт запись.':'Предварительная стоимость. Мастер подтвердит цену и время визита.'}</small>${sample?'':`
        <a id="send" class="btn primary" href="mailto:${esc(d.email)}" hidden>Отправить мастеру ${glyph('arrow')}</a>`}
        <button type="button" class="btn ${sample?'primary':'secondary'}" id="save" disabled>Скачать расчёт ${glyph('download',20)}</button>
        <button type="button" id="copy" disabled>Скопировать текст</button>
        <p role="status" id="notice"></p>
        <textarea id="manual" hidden readonly aria-label="Текст расчёта"></textarea>
      </div>
    </aside>
  </div>
  <a href="#estimate" class="mini" hidden>К расчёту ${glyph('down',16)}<b></b></a>
</section>
<section class="rates" id="rates"><div class="wrap">
  <div class="heading"><h2>Услуги и цены</h2><small>За одно колесо${sample?' · демо':''}</small></div>
  <div class="rate-grid">
    <div class="listing">
      <div class="chooser" aria-label="Расценки по виду работ">
        <button type="button" data-tab="fit" aria-pressed="true">Замена шин</button>
        <button type="button" data-tab="swap" aria-pressed="false">Колёса в сборе</button>
      </div>
      <p data-explain="fit">${esc(d.fitNote)}</p><p data-explain="swap" hidden>${esc(d.swapNote)}</p>
      ${book.map(b=>`<a href="#calc" data-band="${b.min}" aria-label="Рассчитать для группы R${b.min}–R${b.max}"><b>R${b.min}–R${b.max}</b><span data-tag="${b.min}">${rub(fitPrice(b))}</span>${glyph('arrow',19)}</a>`).join('')}
      <small id="surcharge">Доплата за монтаж RunFlat за одну шину — ${rub(d.runflat)}.</small>
    </div>
    ${photo('garage','Мастер устанавливает колесо в мастерской',1100,733)}
  </div>
</div></section>
<section class="wrap storage" id="storage">
  ${photo('storage','Комплекты шин с бирками на стеллажах',1060,707)}
  <div><h2>Хранение шин</h2>
    <p>${esc(d.keepNote)}</p>
    <div class="monthly"><b id="rate"></b><span>за одно колесо в месяц</span></div>
    <a href="#calc" class="btn primary" id="add-storage">Добавить хранение ${glyph('down')}</a>
  </div>
</section>
<section class="wrap faq" id="faq"><h2>Вопросы</h2><div>
${faqs.map(([title,answer])=>`  <details><summary>${esc(title)}${glyph('plus',22)}</summary><p>${esc(answer)}</p></details>`).join('\n')}
</div></section>
</main>
<footer id="contacts"><div class="wrap">
  <div class="footer-top">${brand}
    <div><strong>${esc(d.city)}</strong><p>${sample?'Демонстрационная мастерская':esc(d.address)}</p></div>
    <div><strong>График работы</strong><p>${esc(d.hours)}</p></div>
    ${sample?`<a class="btn primary" href="#calc">К калькулятору ${glyph('up')}</a>`:`<div><a href="${phone}">${esc(d.phone)}</a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div>`}
  </div>
  <div class="fine">${sample?`<p>${note}. Заявки не отправляются.</p>${demo?'<a href="/templates/krug/">О шаблоне и запуске сайта ↗</a>':''}`:`<p>${esc(d.operatorName)}</p><a href="/s/${slug}/privacy">Политика обработки данных</a>`}<a href="#top">Наверх ↑</a></div>
</div></footer>
<dialog id="decoder" aria-labelledby="help-title">
  <div class="popup">
    <button class="dismiss" aria-label="Закрыть" type="button">${glyph('close')}</button>
    <h2 id="help-title">Размер шины</h2>
    <div class="marking" aria-hidden="true"><span id="pattern">205 / 55 R</span><mark>16</mark></div>
    <p>Посмотрите на боковину шины. Число после буквы R — диаметр диска в дюймах. Подсветим его в вашей маркировке.</p>
    <label for="code">Маркировка или диаметр</label>
    <input id="code" maxlength="40" placeholder="Например, 205/55 R16" autocomplete="off" aria-describedby="feedback">
    <small role="status" id="feedback">Поддерживаем диаметры от R13 до R22.</small>
    <button type="button" class="btn primary" id="apply-size">Применить размер ${glyph('down')}</button>
  </div>
</dialog>
</body></html>
`;
}
