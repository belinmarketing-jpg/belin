import {header,footer} from './chrome.mjs';
const team=[
 ['Тимофей Белин','Основатель и руководитель','Контролирует все процессы в студии и отвечает за маркетинг.'],
 ['Дмитрий','Арт-директор','Задаёт визуальное направление и следит за тем, чтобы сайт, реклама и презентации говорили на одном языке.'],
 ['Сергей','Веб-дизайнер','Продумывает последовательность экранов, навигацию и расположение элементов на компьютере и телефоне.'],
 ['Алина','Дизайнер','Работает с графикой, типографикой и оформлением материалов бренда.'],
 ['Владимир','Моушн-дизайнер','Показывает продукт в движении. Продумывает ритм, переходы и анимацию отдельных элементов.'],
 ['Соня','Фронтенд-разработчик','Собирает интерфейсы в браузере. Отвечает за то, как ведут себя меню, фильтры, формы и интерактивные элементы.'],
 ['Олег','Бэкенд-разработчик','Проектирует серверную логику. Связывает интерфейс с данными, настраивает права доступа и интеграции.'],
 ['Степан','SMM и инфлюенс-маркетинг','Работает с соцсетями и рекламными интеграциями у авторов.']
];
const examples=[
 ['Сайт для бизнеса','Пипл','Как запросить расчёт на персонал?','Маркетинг помогает разобраться, какие сведения нужны для оценки. Веб-дизайн выстраивает вопросы в понятном порядке. Разработка связывает поля и отправку запроса. Для переговоров нужны ещё два формата — презентация и коммерческое предложение.','people','people-calculation.webp','Запрос расчёта на сайте Пипл'],
 ['Интернет-магазин','Инжекс','Как выбрать радиатор на 900 Вт?','Сначала нужно связать мощность секции и количество секций. Затем показать подходящие варианты без десятков переходов. Здесь важны и дизайн фильтра, и правильные характеристики в WooCommerce, и проверка корзины на телефоне.','inzheks','inzheks-list.webp','Сравнение вариантов радиаторов в магазине Инжекс'],
 ['Веб-приложение','MindShift','Как показать одну смену с двух сторон?','Кладовщику нужна личная выработка, бригадиру — динамика команды. Проектирование начинается с прав доступа. Сервер рассчитывает показатели, интерфейс показывает каждому свой срез. В кейсе обе роли можно попробовать на демонстрационных данных.','warehouse-saas','mindshift-team.webp','Пример кабинета бригадира с результатами смены']
];
export const studio=`<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/favicon.svg"><meta property="og:image" content="https://belin.su/assets/belin-social.png">
<meta name="twitter:card" content="summary_large_image"><title>Команда BELIN</title></head>
<body><a class="skip" href="#team">К содержанию</a>${header}
<main id="team" class="wrap people-page">
 <section class="team-lead">
   <div><p class="label">Студия BELIN</p><h1>Кто работает<br><span>над проектом</span></h1>
   <p>Покупателю нужно подобрать радиатор, работодателю — рассчитать стоимость смены. Сначала разбираемся, что человек хочет сделать. Так определяем, кого подключить к проекту.</p>
   <a class="stroke" href="#examples">Разобрать на примере <span aria-hidden="true">↓</span></a></div>
   <div class="team-mark"><span>Дизайн</span><span>Разработка</span>
   <img width="1200" height="431" fetchpriority="high" src="/assets/optimized/belin-chrome-1200-db66ab4074.webp" srcset="/assets/optimized/belin-chrome-640-39db775c0f.webp 640w, /assets/optimized/belin-chrome-1200-db66ab4074.webp 1200w" sizes="(max-width:740px) 90vw, 46vw" alt="">
   <span>Маркетинг</span><span>Автоматизация</span></div>
 </section>
 <section class="team-index"><div><h2>Команда</h2><p>Откройте имя, чтобы узнать, за что отвечает специалист.</p></div>
 <div>${team.map(([name,job,role],i)=>`<details ${!i?'open':''}><summary><strong>${name}</strong><span>${job}</span><i aria-hidden="true"></i></summary><p>${role}</p></details>`).join('')}</div>
 </section>
 <section id="examples" class="team-work"><p class="label">Практика</p><h2>Как меняется состав работ</h2>
 <div class="switch-examples">${examples.map(([format,client,question,text,slug,img,alt],i)=>`<input type="radio" name="example" id="example-${i}" ${!i?'checked':''}><label for="example-${i}">${format}</label>
 <article><a class="team-screen shot-${i}" href="/cases/${slug}"><img loading="lazy" src="/assets/cases/${img}" alt="${alt}"></a><div><h3>${question}</h3><p>${text}</p>
 <a href="/cases/${slug}" class="stroke">Кейс «${client}» ↗</a></div></article>`).join('')}</div>
 </section>
 <section class="team-index"><h2>От задачи<br>до запуска</h2><div>
 <h3>01 &nbsp; Сверяем ожидания</h3><p>Разбираем ваши материалы, определяем главное действие клиента и согласуем объём работ, сроки и смету.</p>
 <h3>02 &nbsp; Проверяем сценарий</h3><p>Показываем прототип. На этом этапе видно, каких данных не хватает для выбора и на каком шаге можно упростить форму.</p>
 <h3>03 &nbsp; Собираем и тестируем</h3><p>Проверяем путь клиента на компьютере и телефоне. У магазина проходим от фильтра до корзины, у сервиса сверяем доступные действия для каждой роли.</p>
 <h3>04 &nbsp; Передаём управление</h3><p>Обсуждаем, кто будет менять тексты и цены после запуска. Для проектов с редактором показываем, как обновлять страницы. Дальнейшую поддержку можно согласовать отдельно.</p>
 </div></section>
 <section class="team-index" id="reviews" hidden><h2>Отзывы</h2><div></div></section>
 <section class="team-index team-contact"><h2>С чего начать?</h2><div><p>Опишите, что ваш клиент должен сделать на сайте. Приложите пример или ссылку на текущую версию, если она есть.</p>
 <a class="cut" href="/#contacts">Обсудить задачу ↗</a><a class="stroke" href="/services">Услуги и цены</a></div></section>
</main>${footer}<script src="/assets/public-data.js" defer></script><script src="/site-shell.js" defer></script><script type="module" src="/assets/reviews.mjs"></script></body></html>`;
