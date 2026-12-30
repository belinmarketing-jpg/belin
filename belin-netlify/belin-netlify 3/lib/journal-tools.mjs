import {mergeTemplates,escapeHTML as esc,templateCatalogURL} from '../public/assets/storefront.mjs';

export function budgetWidget(rows=[]){
  const options=mergeTemplates(rows).map(t=>{
    const a=t.annual;
    const rates=a?` data-start="${a.start}" data-monthly="${a.monthly}" data-adaptation="${a.adaptation}" data-info="${esc(a.includes)}"`:'';
    return `<option value="${esc(t.title)}" data-cost="${esc(t.price||'По запросу')}" data-url="${esc(templateCatalogURL(t))}"${rates}>${esc(t.title)}</option>`;
  }).join('');
  return `<div class="art receipt" aria-label="Расчёт первого года"><div class="line"><span>Калькулятор проекта</span><span class="stamp">12 месяцев</span></div>
<div class="tabs" role="group" aria-label="Выберите тип сайта"><button type="button" aria-pressed="false" data-plan="0">Шаблон</button><button type="button" aria-pressed="true" data-plan="1">Tilda</button><button type="button" aria-pressed="false" data-plan="2">Магазин</button></div>
<div class="template-calc" data-opt="0" hidden>
  <div class="choices"><label for="template-model">Шаблон сайта</label><select id="template-model"><option value="">Выберите шаблон</option>${options}</select></div>
  <div class="choices" id="template-extras" hidden><label><input id="custom" type="checkbox"><span id="template-adaptation"></span></label></div>
  <a id="template-catalog-link" href="/templates">Открыть каталог шаблонов ↗</a>
</div>
<div class="choices" data-opt="1"><label for="term">Оплата Tilda</label><select id="term"><option value="6000">Сразу за год</option><option value="9000">По месяцам</option><option value="0">Уже оплачено</option></select></div>
<div class="choices" data-opt="2" hidden><label for="units">Базовых карточек сверх сметы</label><input id="units" type="number" inputmode="numeric" step="1" min="0" max="10000" value="100" aria-describedby="limit"></div>
<div class="slip mono" aria-live="polite" aria-atomic="true"><div class="row"><span id="basis">Лендинг на Tilda</span><b id="start">49&#160;000&#160;₽</b></div><div class="row"><span id="period">Personal · 500&#160;₽ × 12</span><b id="ongoing">6&#160;000&#160;₽</b></div><div class="row" id="extra" hidden><span>Адаптация</span><b id="template-extra-price"></b></div>
<div class="money"><span id="known" class="small">Известные расходы за год</span><output id="sum" class="price">55&#160;000&#160;₽</output><div class="meter" aria-hidden="true"><i style="flex:49"></i><i style="flex:6"></i><i hidden></i></div></div></div>
<p class="caveat" id="limit">Домен и платные сервисы считаются отдельно. Предполагаем, что подписка оплачивается сверх сметы.</p><noscript>Все три расчёта есть в таблице ниже.</noscript></div>`;
}

// Only reviewed interactive components are available to authors.
// Both the selector and the examples work without client-side scripts.
const scenarios=[
  ['che','feed','Челябинск','Лента VK','Вчера я объяснял «Трактору», как играть. Сегодня учусь тормозить.',
   'Хоккей для взрослых с нуля. На первом занятии можно держаться за борт. Форму выдадим.',
   'Болельщик сам признаёт разницу между трибуной и льдом. Смеяться вместе с ним можно уже на первой тренировке.'],
  ['mos','feed','Москва','Лента VK','Я уже месяц играю в хоккей. В метро с баулом не ездил ни разу.',
   'Вечерний хоккей для взрослых. Приходите после работы. Коньки, форму и клюшку получите на катке.',
   'Прокат решает задачу, которая возникла в восемь утра, за двенадцать часов до тренировки.'],
  ['che','search','Челябинск','Поиск Яндекса','Челябинск. Хоккей для взрослых с нуля',
   'Группа для тех, кто впервые на льду. Начнём со стойки и торможения. Есть прокат формы.',
   'По запросу о занятиях с нуля важнее всего понять, на каком уровне будут остальные.'],
  ['mos','search','Москва','Поиск Яндекса','Хоккей для взрослых рядом с метро',
   'Занятия для начинающих в 20:00. Подберём коньки и форму на месте. Посмотрите маршрут от станции.',
   'Человеку, который ищет каток после работы, нужны расписание и понятный путь от метро.'],
];
const selector=(name,caption,choices)=>`<fieldset><legend class="visually-hidden">${caption}</legend>${choices.map(([value,label],i)=>
  `<label><input class="visually-hidden" type="radio" name="${name}" value="${value}" aria-controls="ad-samples" ${i?'':'checked'}><span>${label}</span></label>`
).join('')}</fieldset>`;
export const widgets={
  delivery:`<section aria-label="Задача про доставку"><h3>Курьер всё ещё бесплатный?</h3><p>В корзине две грибные пиццы по 650 ₽. Гость заменил одну на пиццу из половин за 620 ₽. В центре доставка стоит 150 ₽ и становится бесплатной от 1 300 ₽. Сколько теперь заплатит гость?</p><details><summary style="cursor:pointer;color:#0055db">Проверить расчёт</summary><p>1 420 ₽. Еда подешевела на 30 ₽, но сумма за пиццы опустилась до 1 270 ₽. Курьер снова стоит 150 ₽. Покажите эту строку рядом с итогом, чтобы гость увидел, почему заказ стал дороже.</p></details></section>`,
  window:`<section aria-label="Задача на проверку сметы"><h3>Уложимся в 21 000 ₽?</h3>
  <p>Размеры прежние. Обе створки должны открываться. Монтаж заказчик берёт на себя.</p>
  <details><summary style="cursor:pointer;color:#0055db">Сверить ответ</summary><p>Да, останется 760 ₽. Рама стоит 13 440 ₽, две створки добавляют 6 800 ₽. Получается 20 240 ₽ без доставки и отделки.</p></details></section>`,
  cities:`<section class="cities" aria-label="Хоккей для взрослых. Сравнение объявлений">
    <div class="city-head"><b>Первая тренировка</b><span>Учебный пример</span></div>
    <div class="city-filters">
      ${selector('market','Город',[['mos','Москва'],['che','Челябинск']])}
      ${selector('channel','Площадка',[['feed','Лента VK'],['search','Поиск Яндекса']])}
    </div>
    <div id="ad-samples" aria-live="polite" aria-atomic="true">
      ${scenarios.map(([place,channel,city,where,headline,copy,why])=>`<div class="sample" data-place="${place}" data-channel="${channel}">
        <div class="sample-ad">
          ${channel==='feed'?'<img src="/assets/journal/ice.webp" width="960" height="640" alt="Хоккеист держится за борт и делает первый шаг на лёд" loading="lazy">':''}
          <div><small>${city} · ${where}</small><h3>${esc(headline)}</h3><p>${esc(copy)}</p></div>
        </div><p class="sample-note">${esc(why)}</p>
      </div>`).join('')}
    </div>
  </section>`,
  budget:budgetWidget(),
  platform:"<div class=\"art choose\"><div class=\"line\"><span>Что вы будете менять?</span><span class=\"stamp\" id=\"position\">02 / 03</span></div>\n<div class=\"tabs\" role=\"group\" aria-label=\"Задача для сайта\"><button type=\"button\" aria-pressed=\"false\" data-case=\"0\">Страницы</button><button type=\"button\" aria-pressed=\"true\" data-case=\"1\">Товары</button><button type=\"button\" aria-pressed=\"false\" data-case=\"2\">Правила</button></div>\n<div role=\"img\" aria-label=\"Карточка радиатора из магазина «Инжекс»\" class=\"layer\" data-show=\"1\"><img loading=\"lazy\" class=\"slice0\" src=\"/assets/cases/tss-original.jpg\" width=\"1200\" height=\"1553\" alt=\"\"><img loading=\"lazy\" class=\"slice1\" src=\"/assets/cases/inzheks-detail.webp\" width=\"1440\" height=\"900\" alt=\"\"><img loading=\"lazy\" class=\"slice2\" src=\"/assets/cases/mindshift-team.webp\" width=\"393\" height=\"791\" alt=\"\"></div>\n<div aria-live=\"polite\"><div class=\"answer\" hidden><strong>Tilda</strong><p>Отделу продаж нужно обновить страницу доставки и сразу принять запрос. Проверьте этот путь на примере «ТехСнабСтроя».</p><a href=\"#part-2\">К сайту поставщика ↓</a></div><div class=\"answer\"><strong>WordPress + WooCommerce</strong><p>Две похожие модели, разные артикулы и остатки. Разберём заказ радиатора в магазине «Инжекс».</p><a href=\"#part-3\">К разбору магазина ↓</a></div><div class=\"answer\" hidden><strong>Свой сервис</strong><p>В MindShift сотрудник и бригадир видят разные итоги одной смены. Начните со схемы расчётов и прав доступа.</p><a href=\"#part-4\">К разбору MindShift ↓</a></div></div></div>" ,
  leads:"<div class=\"art route\"><div class=\"line\"><span>Что вы наблюдаете?</span><span class=\"stamp\">Выберите шаг</span></div>\n<div class=\"check\" role=\"group\" aria-label=\"Где теряется заявка\"><button aria-pressed=\"false\" type=\"button\" data-stage=\"0\"><span>01</span>Нет нужных посетителей</button><button aria-pressed=\"false\" type=\"button\" data-stage=\"1\"><span>02</span>Заходят, но не пишут</button><button aria-pressed=\"false\" type=\"button\" data-stage=\"2\"><span>03</span>Форма не отправляется</button><button aria-pressed=\"true\" type=\"button\" data-stage=\"3\"><span>04</span>Успех на экране, заявки нет</button><button aria-pressed=\"false\" type=\"button\" data-stage=\"4\"><span>05</span>Заявка есть, ответа нет</button></div>\n<div class=\"advice\" aria-live=\"polite\"><div class=\"cue\" hidden><b>Вход на сайт</b><p>Сверьте запрос и страницу входа. Заказчик ищет бригаду на склад, а по ссылке открывается страница вакансий? Проверьте объявление и адрес.</p><a href=\"#part-1\">Как проверить ↓</a></div><div class=\"cue\" hidden><b>Предложение</b><p>Откройте страницу на телефоне. Видно ли, что посчитают и что нужно подготовить? Проверьте это на одном конкретном заказе.</p><a href=\"#part-2\">Как проверить ↓</a></div><div class=\"cue\" hidden><b>Заполнение</b><p>Повторите ввод с мобильной клавиатуры. Проверьте формат телефона, подсказку у неверного поля и сохранность остальных ответов.</p><a href=\"#part-3\">Как проверить ↓</a></div><div class=\"cue\"><b>Доставка</b><p>Найдите контрольную запись в системе приёма. Если запись есть, проверьте уведомление и создание карточки у менеджера.</p><a href=\"#part-4\">Как проверить ↓</a></div><div class=\"cue\" hidden><b>Обработка</b><p>Проверьте владельца заявки, время первого ответа и замещение в выходной. Сравните с обещанием на странице.</p><a href=\"#part-5\">Как проверить ↓</a></div></div></div>" ,
};
