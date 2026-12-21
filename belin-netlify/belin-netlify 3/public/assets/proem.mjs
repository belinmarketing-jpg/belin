import {escapeHTML as esc} from './storefront.mjs';

export const defaults={
  company:'Проём',location:'Челябинск',headline:'Ремонт квартир',highlight:'под ключ',
  description:'От первого замера до укладки паркета. Посчитайте работы и материалы для своей квартиры без звонка и регистрации.',
  phone:'',email:'',operatorName:'',privacyText:'',
  primary:'#d8fa70',deep:'#202420',background:'#f8f7f2',
  heroImage:'',beforeImage:'',kitchenImage:'',bathImage:'',
  seoTitle:'Ремонт квартир под ключ в Челябинске — Проём',
  seoDescription:'Посчитайте стоимость ремонта по площади квартиры. Сравните виды отделки, посмотрите примеры и сохраните расчёт работ и материалов.',
  defaultArea:64,refresh:5200,complete:11500,design:16500,
  refreshBase:850,completeBase:3400,designBase:4900,standard:3800,premium:7600,removal:1200,
  lightText:'Подготовим стены под покраску, обновим цвет, уложим напольное покрытие и заменим плинтусы. Сохраняем исправные коммуникации.',
  fullText:'Выровняем основания, разведём электрику и трубы, подготовим санузел. Затем займёмся плиткой, стенами, полом и светом.',
  designText:'Выполним капитальный ремонт по вашему проекту. Заложим скрытые двери, теневые примыкания и сложную раскладку плитки.',
  kitchenText:'Сначала сверяем план кухни с реальными размерами техники. Выводы воды и розетки размечаем до укладки фартука, чтобы они не оказались за посудомоечной машиной.',
  bathText:'Раскладку начинаем с видимых углов. До облицовки проверяем гидроизоляцию, оставляем доступ к кранам и фотографируем трассы труб.'
};
const limits={company:32,location:70,headline:86,highlight:58,description:390,phone:50,email:150,operatorName:300,privacyText:25000,seoTitle:200,seoDescription:500,lightText:500,fullText:500,designText:500,kitchenText:600,bathText:600};
const images=['heroImage','beforeImage','kitchenImage','bathImage'];
const packages=[
 ['refresh','Косметический','lightText'],['complete','Капитальный','fullText'],['design','По дизайн-проекту','designText']
];
const numbers=[['defaultArea','Площадь по умолчанию, м²'],['refresh','Косметический'],['refreshBase','Черновые для косметического'],['complete','Капитальный'],['completeBase','Черновые для капитального'],['design','По проекту'],['designBase','Черновые по проекту'],['standard','Базовая отделка'],['premium','Улучшенная отделка'],['removal','Демонтаж']];
export function normalizeContent(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Проверьте настройки сайта');
  const data={...defaults};
  for(const [key,max] of Object.entries(limits)){
    if(!(key in input))continue;
    if(typeof input[key]!=='string'||input[key].length>max)throw Error('Проверьте поле '+key+' (до '+max+' знаков)');
    data[key]=input[key].trim();
  }
  for(const key of ['primary','deep','background']){
    if(!(key in input))continue;
    if(typeof input[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(input[key]))throw Error('Проверьте цвет');
    data[key]=input[key];
  }
  for(const key of images){
    if(!(key in input))continue;
    const value=input[key];
    if(value==='')continue;
    try{
      if(typeof value!=='string'||value.length>2000||/[\s\\]/.test(value))throw Error();
      const url=new URL(value);
      if(url.protocol!=='https:'||url.password||url.username)throw Error();
      data[key]=url.href;
    }catch{throw Error('Для фотографии нужна прямая HTTPS-ссылка');}
  }
  for(const [key,label] of numbers){
    if(!(key in input))continue;
    const n=input[key],area=key==='defaultArea',min=area?10:1,max=area?300:1000000;
    if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+' — целое число от '+min+' до '+max);
    data[key]=n;
  }
  return data;
}
export function validatePublication(input){
  const d=normalizeContent(input);
  if(!d.operatorName||d.privacyText.length<100)throw Error('Заполните данные оператора и согласованную политику обработки данных');
  if(!/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(d.email)||d.email==='hello@example.ru'||d.phone.replace(/\D/g,'').length<10)throw Error('Укажите телефон и почту для связи');
  if(Object.keys(limits).some(k=>!d[k]))throw Error('Укажите название, город, тексты и настройки для поиска');
  if(Boolean(d.heroImage)!==Boolean(d.beforeImage))throw Error('Для сравнения добавьте обе фотографии или оставьте иллюстрации');
  return d;
}

// The dashboard already owns identity, draft versions and persistence.
export function editorFields(page,field){
  if(page==='home')return field('Город','location')+field('Бюро','company')+field('Заголовок','headline')+field('Вторая строка','highlight')+field('Вводный текст','description','textarea');
  if(page==='services')return '<div class="group"><h2>Калькулятор · ставки в ₽/м²</h2>'+numbers.map(([key,label])=>field(label,key,'number')).join('')+'</div><div class="group"><h2>Что входит в работы</h2>'+packages.map(([,label,key])=>field(label,key,'textarea')).join('')+'</div>';
  if(page==='design')return '<div class="group"><h2>Цвета</h2>'+['primary','deep','background'].map((k,i)=>field(['Акцент','Текст и тёмный фон','Светлый фон'][i],k,'color')).join('')+'</div><div class="group"><h2>Интерьеры</h2><p class="hint">Прямые ссылки HTTPS. Для сравнения нужны два общих плана одной комнаты. Если оставить поля пустыми, сохранятся демонстрационные визуализации.</p>'+images.map((key,i)=>field(['После ремонта','До ремонта','Кухня','Ванная'][i],key,'url')).join('')+field('Рассказ о кухне','kitchenText','textarea')+field('Рассказ о ванной','bathText','textarea')+'</div>';
  if(page==='contacts')return field('Телефон','phone')+field('Email','email')+field('Оператор персональных данных','operatorName')+field('Политика обработки данных','privacyText','textarea')+'<div class="note">Посетитель может позвонить или передать расчёт через свою почту. В демо связь отключена.</div>';
}
const art='/templates/proem/media/';
const icon=(name='arr')=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({
  arr:'M5 19 19 5M6 5h13v13',down:'M5 5l14 14M5 19h14V5',pin:'M12 22S4.5 14.8 4.5 9.5a7.5 7.5 0 0 1 15 0C19.5 14.8 12 22 12 22ZM15 9.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',copy:'M9 8h11v13H9zM5 16H3V3h11v2',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',menu:'M2 8h20M2 16h20',close:'M4 4l16 16M20 4 4 20',expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',plus:'M4 12h16M12 4v16'
})[name]+'"/></svg>';
const logo='<svg viewBox="0 0 44 40" fill="currentColor" aria-hidden="true"><path d="M1 39V20a19 19 0 0138 0v19h-7V20a12 12 0 00-24 0v19z"/><path d="M12 39V20a8 8 0 0116 0v19h-6V20a2 2 0 00-4 0v19z"/></svg>';
const number=n=>n.toLocaleString('ru-RU',{useGrouping:'always'});
const money=n=>number(n)+' ₽';
export function render(input,{slug='',preview=false,demo=false}={}){
  const d=normalizeContent(input),example=preview||demo;
  if(!example&&!/^proem-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(slug))throw Error('Проверьте адрес сайта');
  const name='<a class="brand" href="#start">'+logo+esc(d.company)+'</a>';
  const pic=(key,file,alt,wide)=>`<img class="${file}" width="${wide?1659:812}" height="${wide?948:1015}" src="${esc(d[key]||art+file+'.webp')}" ${wide&&!d[key]?'srcset="'+art+file+'-s.webp 900w, '+art+file+'.webp 1659w" sizes="(max-width:680px) 140vw, 100vw"':''} alt="${esc(alt)}" ${file==='room'?'fetchpriority="high"':wide?'fetchpriority="low"':'loading="lazy"'}>`;
  const contact=example?'#contact':'tel:'+d.phone.replace(/[^+\d]/g,'');
  const label=example?'Обсудить ремонт':esc(d.phone);
  const treatments=[['none','Свои',0],['standard','Базовые',d.standard],['premium','Улучшенные',d.premium]];
  const disclaimer=demo?'Демо · данные и цены условные':preview?'Предпросмотр · отправка отключена':'';
  return `<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.seoTitle)}${example?' · Демо':''}</title>
<meta name="description" content="${esc(d.seoDescription)}">${example?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="icon" href="/templates/proem/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="/templates/proem/style.css">
<style>:root{--accent:${d.primary};--ink:${d.deep};--paper:${d.background}}</style>
<script defer src="/templates/proem/site.js"></script></head>
<body id="start">
<main>
<section class="hero" aria-label="Интерьер до и после ремонта">
  <div class="scene">${pic('heroImage','room','Гостиная после ремонта',true)}${pic('beforeImage','before','Гостиная до ремонта',true)}</div>
  <header class="wrap top">${name}
    <nav id="links" aria-label="Разделы"><a href="#cost">Стоимость</a><a href="#detail">Интерьеры</a><a href="#path">Этапы</a><a href="#answers">Вопросы</a><a href="#contact">Контакты</a></nav>
    <a class="outline" href="${contact}">${label} ${icon()}</a><button type="button" class="menu" aria-label="Меню" aria-controls="links" aria-expanded="false">${icon('menu')}${icon('close')}</button>
  </header>
  <div class="wrap pitch">
    <p class="local">${icon('pin')} ${esc(d.location)}</p>
    <h1>${esc(d.headline)}<br><span>${esc(d.highlight)}</span></h1>
    <p class="lead">${esc(d.description)}</p>
    <a class="solid" href="#cost">Рассчитать стоимость ${icon('down')}</a>
  </div>
  <div class="wrap compare">
    <span class="caption">${disclaimer?esc(disclaimer):!d.heroImage?'Визуализация интерьера':'Гостиная · До и после'}</span>
    <div role="group" aria-label="Сравнить интерьер">
      <button type="button" data-view="before" aria-pressed="false">До ремонта</button>
      <button type="button" data-view="room" aria-pressed="true">После</button>
    </div>
    <button class="zoom" type="button" aria-label="Рассмотреть интерьер" data-zoom="room">${icon('expand')}</button>
  </div>
</section>
<section class="wrap block" id="cost">
  <div class="section-title"><p class="index">01 / Калькулятор</p><h2>Во сколько обойдётся ремонт?</h2></div>
  <div class="estimate">
    <div class="inputs">
      <div class="size"><label for="area">Площадь квартиры</label><div><input id="area" type="text" inputmode="decimal" value="${d.defaultArea}" maxlength="7" aria-describedby="error"> м²</div></div>
      <input type="range" min="10" max="300" step="0.1" value="${d.defaultArea}" aria-label="Изменить площадь" id="range">
      <div class="scale"><span>10 м²</span><span>300 м²</span></div>
      <p class="error" id="error" role="alert"></p>
      <fieldset><legend>Вид ремонта</legend>
        <div class="options work">${packages.map(([id,n,k],i)=>`<label><input type="radio" name="work" value="${d[id]}" data-base="${d[id+'Base']}" ${i===1?'checked':''}><span>${n}</span><small>${money(d[id])}/м²</small></label>`).join('')}</div>
        ${packages.map(([,n,k],i)=>`<p class="explain" data-work ${i===1?'':'hidden'}>${esc(d[k])}</p>`).join('')}
      </fieldset>
      <fieldset><legend>Чистовые материалы</legend><div class="options">
        ${treatments.map(([,n,rate],i)=>`<label><input type="radio" name="finish" value="${rate}" ${i===1?'checked':''}><span>${n}</span><small>${money(rate)}/м²</small></label>`).join('')}</div>
        <p data-finish class="explain" hidden>Вы покупаете отделочные материалы сами. В расчёте остаются работы и черновые материалы.</p>
        <p data-finish class="explain">Заложим моющуюся краску, ламинат и плитку стандартного формата.</p>
        <p data-finish class="explain" hidden>Заложим износостойкую краску, инженерную доску и керамогранит.</p>
      </fieldset>
      <label class="remove"><input type="checkbox" id="strip" value="${d.removal}">Снять старую отделку <span>+${money(d.removal)}/м²</span></label>
    </div>
    <aside class="ticket" aria-label="Предварительная стоимость">
      <div class="ticket-top"><span>Предварительно</span>${logo}</div>
      <strong id="total" aria-live="polite">—</strong><p id="unit"></p>
      <dl>${['Работы','Черновые материалы','Чистовые материалы','Демонтаж'].map((s,i)=>`<div><dt>${s}</dt><dd data-line="${i}">—</dd></div>`).join('')}</dl>
      <p>${example?'Цены приведены для примера. ':''}Мебель, техника, сантехнические приборы, проект и вывоз мусора в расчёт не входят. Итог уточняется после замера.</p>
      <button type="button" id="download" class="solid" disabled>Скачать расчёт ${icon('download')}</button>
      <button type="button" id="copy" disabled>Скопировать ${icon('copy')}</button>
      <textarea id="manual" hidden readonly aria-label="Скопируйте расчёт"></textarea>
      <p id="status" role="status"></p>
      <noscript>Для расчёта включите JavaScript. Ставки за квадратный метр указаны рядом с вариантами ремонта.</noscript>
    </aside>
  </div>
</section>
<section id="detail" class="wrap block">
  <div class="section-title"><p class="index">02 / Интерьеры</p><h2>Что важно до чистовой отделки</h2></div>
  <div class="gallery">${[['kitchen','Кухня','Фартук и розетки'],['bath','Ванная','Плитка и доступ к трубам']].map(([key,title,subtitle])=>`<figure><button type="button" data-zoom="${key}" aria-label="Увеличить фото · ${title}">${pic(key+'Image',key,title,false)}<i>${icon('expand')}</i></button><figcaption><small>${title}${!d[key+'Image']?' · визуализация':''}</small><h3>${subtitle}</h3><p>${esc(d[key+'Text'])}</p></figcaption></figure>`).join('')}</div>
</section>
<section id="path" class="steps"><div class="wrap block">
  <div class="section-title"><p class="index">03 / Этапы</p><h2>Путь от замера до ключей</h2></div>
  <ol>${[['Замер','Проверяем геометрию комнат и состояние коммуникаций. Отмечаем, что сохраняем и что придётся снять.'],['План и бюджет','Сверяем перечень работ, материалы и порядок оплаты. Договариваемся, как согласовывать изменения.'],['Ремонт','Идём от разводки сетей к отделке. Перед тем как закрыть стены, показываем, где проходят трубы и проводка.'],['Приёмка','Проверяем комнаты по списку работ, сверяем замечания и передаём фотографии скрытых коммуникаций.']].map(([t,p])=>`<li><h3>${t}</h3><p>${p}</p></li>`).join('')}</ol>
</div></section>
<section class="wrap block" id="answers">
  <div class="section-title"><p class="index">04 / Вопросы</p><h2>До начала работ</h2></div>
  ${[['Какую площадь указать?','Возьмите общую площадь помещений, которые предстоит ремонтировать, по полу. Исключите балкон и комнаты, где не будет работ. Для ремонта только ванной или кухни потребуется отдельный расчёт.'],['Что считается черновым материалом?','Смеси для выравнивания, грунтовка, клей и расходники. При капитальном ремонте учитываем также кабель, трубы и материалы для гидроизоляции.'],['Можно купить материалы самостоятельно?','Да. Выберите «Свои» в разделе чистовых материалов. До заказа проверьте с мастером количество, запас на подрезку и срок поставки.'],['Когда станет известна окончательная цена?','После осмотра квартиры и согласования перечня работ. Состояние оснований, количество электроточек и сложные узлы могут изменить расчёт. Согласуйте их до начала ремонта.']].map(([t,p])=>`<details><summary>${t} ${icon('plus')}</summary><p>${p}</p></details>`).join('')}
</section>
</main>
<footer id="contact"><div class="wrap block">
  ${name}<h2>${example?'Примерьте ремонт к своей квартире':'Обсудим вашу квартиру?'}</h2>
  ${example?`<p>${preview?'Это предпросмотр.':'Это демонстрация шаблона «Проём». Интерьеры и ставки приведены для примера.'} Можно сохранить расчёт. Заявки не отправляются.</p><a class="solid" href="#cost">К калькулятору ${icon()}</a>${demo?'<a class="catalog" href="/templates/proem/">О шаблоне и запуске сайта ↗</a>':''}`:`<p>${esc(d.location)} · Пришлите расчёт и план квартиры. Обсудим объём работ и договоримся о замере.</p><a class="solid" data-email href="mailto:${esc(d.email)}">Отправить расчёт по почте ${icon()}</a><a class="catalog" href="${contact}">${esc(d.phone)}</a><p>${esc(d.email)} · <a href="/s/${slug}/privacy">Политика обработки данных</a></p>`}
</div></footer>
<dialog id="lightbox" aria-label="Просмотр интерьера"><button class="dismiss" aria-label="Закрыть фото">${icon('close')}</button><img alt=""><div class="picker" role="group" aria-label="Вид комнаты"><button data-view="before">До ремонта</button><button data-view="room">После</button></div></dialog>
</body></html>`;
}
