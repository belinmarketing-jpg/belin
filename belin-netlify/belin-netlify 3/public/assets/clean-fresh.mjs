const root='/templates/clean/demo/';
const shapes={
  arrow:'M4 12h16M13 5l7 7-7 7',up:'M5 19 19 5M6 5h13v13',plus:'M4 12h16M12 4v16',menu:'M2 8h20M2 16h20',close:'M5 5l14 14m0-14L5 19',
  star:'M12 1C13.5 9 15 10.5 23 12 15 13.5 13.5 15 12 23 10.5 15 9 13.5 1 12 9 10.5 10.5 9 12 1Z',
  home:'M2 10l10-8 10 8v11H2ZM9 21v-8h6v8',
  tub:'M3 11V5a3 3 0 0 1 6 0M2 11h20l-1 5a4 4 0 0 1-4 3H7a4 4 0 0 1-4-3ZM6 19v2m12-2v2M14 4h6m-3-3v6',
  brush:'M3 3h18v5a4 4 0 0 1-4 4h-3v7a2 2 0 0 1-4 0v-7H7a4 4 0 0 1-4-4ZM3 8h18',
  check:'m4 12 5 5L20 6'
};
const icon=(key,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="${key==='star'?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[key]}"/></svg>`;
const type=['regular','deep','repair'];
const rooms=[
  ['living','Гостиная','Удалим пыль с открытых поверхностей','Пропылесосим ковры и мягкую мебель','Вымоем пол и плинтусы','Протрём двери и верх шкафов','Уберём мелкую строительную пыль'],
  ['kitchen','Кухня','Вымоем раковину и смеситель','Очистим плиту и столешницу','Протрём фасады шкафов','Удалим жир с фартука и вытяжки снаружи','Вымоем пустые шкафы изнутри'],
  ['bath','Ванная','Вымоем ванну или душевую кабину','Очистим сантехнику и раковину','Отполируем зеркала','Вымоем плитку на всю высоту','Снимем остатки защитной плёнки']
];
export function freshClean(d,{preview,demo,runtime,privacyUrl,phoneHref},esc){
 const name=esc(d.company),brand=`<a href="#top" class="logo"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M37 9a19 19 0 1 0 0 30" stroke="currentColor" fill="none" stroke-width="10"/><path d="M32 9q1 14 15 15-14 1-15 15-1-14-15-15 14-1 15-15" fill="currentColor"/></svg>${name}</a>`;
 const order=`<button class="btn" type="button" data-modal>Заказать уборку ${icon('up',17)}</button>`;
 const nav=`<a href="#services">Услуги</a><a href="#about">Что входит</a><a href="#calculator">Калькулятор</a><a href="#faq">Вопросы</a><a href="#contacts">Контакты</a>`;
 const sample=demo?'Демо · заявки не отправляются':'Предпросмотр · отправка отключена';
 const price=x=>Number(x).toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
 const extras=[['Мытьё окон',800],['Внутри холодильника',600],['Внутри духовки',600],['Глажка',400]];
 return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.seoTitle)}</title><meta name="description" content="${esc(d.seoDescription)}">
${preview?'<meta name="robots" content="noindex,nofollow">':''}
<meta name="theme-color" content="${d.background}">
<link rel="icon" href="${root}mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/fonts/onest.css"><link rel="stylesheet" href="${root}style.css">
<style>:root{--deep:${d.deep};--green:${d.primary};--paper:${d.background}}</style></head>
<body id="top">
<header class="wrap top">${brand}<nav id="navlinks" aria-label="Меню сайта">${nav}</nav>${order}
<button type="button" id="burger" aria-controls="navlinks" aria-label="Меню" aria-expanded="false">${icon('menu',26)}${icon('close',26)}</button></header>
<main>
<section class="hero${d.heroImage?' custom':''}">
  <picture>${d.heroImage?'':`<source media="(max-width:700px)" srcset="${root}media/glass-s.webp">`}<img src="${esc(d.heroImage||root+'media/glass.webp')}" width="1672" height="941" alt="" fetchpriority="high"></picture>
  <div class="copy">
    <p class="kicker">${icon('star',18)} Уборка квартир и домов</p>
    <h1>${esc(d.headline)}<span>${esc(d.highlight)}</span></h1>
    <p class="lead">${esc(d.description)}</p>
    <div class="actions"><a class="btn" href="#calculator">Рассчитать стоимость ${icon('arrow')}</a><a class="sub" href="#services">Услуги ${icon('plus',17)}</a></div>
  </div>
</section>
<section class="wrap block" id="services">
  <div class="heading"><h2>Какая уборка нужна?</h2>${preview?`<small>${sample}</small>`:''}</div>
  <div class="packages">${d.services.map((s,i)=>`<a class="service" data-kind="${type[i]}" href="#calculator">
   <div><i>${icon(['home','tub','brush'][i],32)}</i>${icon('up',25)}</div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p><b>${esc(s.price)}</b>
  </a>`).join('')}</div>
</section>
<section class="wrap tour" id="about">
  <div class="photos">${rooms.map(([id,n],i)=>`<img alt="${n}" src="${root}media/${id}.webp" width="600" height="600" loading="lazy" ${i?'hidden':''} data-room-image="${id}">`).join('')}</div>
  <div><p class="kicker">${icon('star',18)} По комнатам</p><h2>Что входит в уборку</h2>
  <div class="tabs">${rooms.map(([id,n],i)=>`<button data-room="${id}" type="button" aria-pressed="${!i}">${n}</button>`).join('')}</div>
  <div class="lists" aria-live="polite">${rooms.map(([id,n,...tasks],i)=>`<ul aria-label="${n}" data-list="${id}" ${i?'hidden':''}>${tasks.map((v,j)=>`<li ${j>2?'data-level="'+(j-2)+'" hidden':''}>${icon('check')}${v}</li>`).join('')}</ul>`).join('')}</div>
  <label class="chosen">Формат уборки<select id="tour-kind">${d.services.map((s,i)=>`<option value="${type[i]}">${esc(s.title)}</option>`).join('')}</select></label>
  <a class="sub" href="#calculator">Рассчитать этот вариант ${icon('arrow')}</a></div>
</section>
<section class="wrap block" id="calculator"><h2>Рассчитайте стоимость</h2>
  <div class="calc">
    <div class="controls">
      <label>Тип уборки<select id="type">${d.services.map((s,i)=>`<option value="${type[i]}">${esc(s.title)}</option>`).join('')}</select></label>
      <label>Количество комнат<select id="rooms"><option value="1">1 комната</option><option value="2">2 комнаты</option><option value="3">3 комнаты</option><option value="4">4+ комнат</option></select></label>
      <label class="range" for="area">Площадь помещения <strong id="areaValue">50 м²</strong></label>
      <input id="area" type="range" min="20" max="250" step="5" value="50">
      <div class="ends"><span>20 м²</span><span>250 м²</span></div>
      <fieldset><legend>Дополнительно</legend>${extras.map(([name,v])=>`<label class="extra"><input type="checkbox" value="${v}" data-extra="${name}">${name} <b>+${v} ₽</b></label>`).join('')}</fieldset>
    </div>
    <div class="receipt">
      <h3>Ваша уборка ${icon('star',28)}</h3><div id="breakdown"></div>
      <div class="result"><p>Предварительная стоимость</p><strong id="price" aria-live="polite">${price(d.basePrice)}</strong></div>
      <p>Окончательную сумму согласуем до выезда.</p>
      <button class="btn" type="button" id="calcOrder">Оставить заявку ${icon('up',18)}</button>
      <button type="button" id="reset">Сбросить расчёт</button>
    </div>
  </div>
</section>
<section class="wrap faq" id="faq"><h2>Частые вопросы</h2><div>
 ${[['Что влияет на цену?','Формат уборки, метраж и дополнительные услуги. При трёх комнатах прибавляем 200 ₽, при четырёх и более — 400 ₽. Для каждого формата действует минимальная цена.'],
 ['Нужно ли покупать средства?','Обсудите с менеджером, какие средства и инвентарь привезёт команда. Расскажите заранее о деликатных покрытиях и предпочтениях по отдушкам.'],
 ['Нужно ли быть дома?','Можно встретить команду и вернуться к окончанию уборки. Способ доступа и время приёмки согласуем перед выездом.'],
 ['Как согласовать время?',preview?'Это демоверсия. Здесь можно рассчитать стоимость и проверить заполнение формы. Заявки не отправляются.':'Оставьте в заявке удобную дату и время. Менеджер уточнит детали и подтвердит визит.']].map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}
</div></section>
</main>
<footer id="contacts"><div class="wrap"><div class="footer-top">${brand}${preview?`<b>${sample}</b>`:`<div><a href="tel:${phoneHref}"><b>${esc(d.phone)}</b></a><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div>`}${order}</div>
<div class="fine"><span>© <span id="year"></span> ${name}</span><a href="${privacyUrl}">${preview?'О данных в демо':'Политика обработки данных'}</a><a href="${demo?'/templates/clean/':'https://belin.su'}">${demo?'О шаблоне Clean':'BELIN'} ↗</a></div>
${preview?`<p id="preview-policy">${demo?'Форма работает только для демонстрации. Данные не отправляются и не сохраняются сайтом.':esc(d.privacyText||'Здесь будет политика клиента.')}</p>`:''}
</div></footer>
<dialog id="modalback" aria-labelledby="modalTitle">
  <button type="button" id="closeModal" aria-label="Закрыть">${icon('close',25)}</button>
  <h2 id="modalTitle">Заказать уборку</h2>
  <p>${preview?sample+'. Используйте вымышленные контакты.':'Уточним детали уборки и подтвердим время.'}</p>
  <form id="orderForm" method="dialog">
    <label>Имя<input name="name" maxlength="80" required pattern=".*\\S.*"></label>
    <label>Телефон или Telegram<input name="contact" maxlength="100" required pattern=".*\\S.*"></label>
    <label>Детали уборки<textarea name="details" maxlength="2000" rows="4"></textarea></label>
    <label class="consent"><input name="consent" type="checkbox" required> <span>Соглашаюсь на обработку данных согласно <a href="${privacyUrl}" ${preview?'':'target="_blank" rel="noopener"'}>политике</a></span></label>
    ${preview?`<p id="policy-note" hidden>${demo?'Данные из формы не передаются и не сохраняются сайтом.':esc(d.privacyText||'Здесь будет политика клиента.')}</p>`:''}
    <input name="website" tabindex="-1" autocomplete="off" hidden>
    <button class="btn" type="submit">${preview?'Проверить заявку':'Отправить заявку'} ${icon('up',17)}</button>
    <div id="formStatus" role="status"></div>
  </form>
</dialog>${runtime}</body></html>
`;
}
