// Public case only. Reconstruct a small fictional shift on the server. No warehouse credentials,
// operational endpoints, employee profiles or Supabase records are read by this model.
const crew=[
  [51,54,32,46,52,55],
  [48,52,50,53,49,50],
  [52,49,53,51,50,55],
  [49,51,49,52,48,53]
];
const target=50,rate=20;
const money=x=>x.toLocaleString('ru-RU')+' ₽';
const time=h=>String(h).padStart(2,'0')+':00';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const kpi=(n,plan)=>Math.round(n*100/plan);
const lines=[
  ['Первые 51 позиция готовы. Какая часть маршрута заняла больше всего времени?',
   'Как прошёл первый час? Если есть неудобное место, давай посмотрим его вместе.'],
  ['За час собраны 54 позиции при плане 50. Что помогло пройти участок быстрее?',
   'Сегодня здорово получается. Есть приём, которым хотелось бы поделиться с командой?'],
  ['За последний час собрано 32 позиции, за прошлый — 54. На каком шаге ушло больше времени?',
   'Вижу, что этот час был сложнее. Давай вместе пройдём один заказ. Где пригодится моя помощь?'],
  ['Сейчас 46 позиций, на 14 больше прошлого часа. Что удалось изменить?',
   'Похоже, сейчас стало легче. Какой участок всё ещё стоит посмотреть вместе?'],
  ['В этом часу уже 52 позиции при плане 50. Какой шаг сработал лучше всего?',
   'Спасибо, что рассказал о трудном месте. Что ещё можно сделать, чтобы тебе было удобнее?'],
  ['Сейчас 55 позиций за час. Что из сегодняшних решений стоит сохранить на завтра?',
   'Спасибо за смену. Давай подумаем, что поможет завтра начать спокойнее.']
];
// Each pair is a sample answer and a possible next step, never a diagnosis inferred from KPI.
const replies=[
  [['Сканер зависает','Проверить терминал и дать запасной. Через час уточнить, ушли ли паузы.'],
   ['Новый маршрут','Пройти первый заказ вместе, отметить сложные ячейки и договориться о следующей сверке.']],
  [['Помог новый маршрут','Уточнить, какие переходы удалось сократить. Показать маршрут соседней группе.'],
   ['Стало меньше ожидания','Узнать, как организовали подачу товара. Сверить очереди в других зонах.']],
  [['Жду пополнения','Проверить наличие на полке и связаться с пополнением. Пока товар в пути, выбрать доступные ячейки.'],
   ['Путаюсь в адресах','Вместе сверить адрес на терминале с меткой на полке и разобрать две соседние ячейки.']],
  [['Привезли товар','Проверить оставшиеся пустые ячейки до начала следующего часа.'],
   ['Разобрался с адресами','Попросить показать следующий адрес и убедиться, что маркировка читается.']],
  [['Всё работает','Уточнить, что помогло. Зафиксировать удачное решение для следующей смены.'],
   ['Есть очередь','Посмотреть очередь на упаковке и договориться с соседней зоной о разгрузке.']],
  [['Нужен инструктаж','Запланировать короткий показ в начале следующей смены и выбрать наставника.'],
   ['Можно передать опыт','Предложить показать удачный приём на следующей планёрке, если сотруднику удобно.']]
];
export const shiftFrames=crew[0].map((units,i)=>{
  const sums=crew.map(series=>sum(series.slice(0,i+1)));
  const plan=target*(i+1),total=sums[0],teamTotal=sum(sums);
  const delta=i?units-crew[0][i-1]:0;
  const percent=kpi(units,target),personal=kpi(total,plan),team=kpi(teamTotal,plan*crew.length);
  const trend=i===0?'Начало смены':delta<0?'Снижение темпа':percent<100?'Темп растёт':i===4?'Снова в плане':'Выше плана';
  const range=time(i+8)+'–'+time(i+9);
  return {range,units,total,personal,percent,team,
    values:{range,units,percent:percent+'%',personal:personal+'%',total,pay:money(total*rate),
      team:team+'%',teamTotal,plan,hour:time(i+9),trend,
      below:sums.filter(n=>n<plan).length,met:sums.filter(n=>n>=plan).length,
      delta:i?(delta>0?'+':'')+delta+' к прошлому часу':'Первый час',...Object.fromEntries(sums.map((n,j)=>['person'+j,kpi(n,plan)+'%'])),
      fact:units+' из '+target+' позиций',period:total+' из '+plan+' позиций',
      formula:units+' ÷ '+target+' × 100 = '+percent+'%',
      summary:total+' ÷ '+plan+' × 100 ≈ '+personal+'%',
      command:teamTotal+' ÷ '+plan*crew.length+' × 100 ≈ '+team+'%',
      payout:total+' × '+rate+' ₽ = '+money(total*rate)},
    lines:lines[i],replies:replies[i]};
});
export const startHour=2;
const start=shiftFrames[startHour];
const val=key=>`<span data-value="${key}">${start.values[key]}</span>`;
const pair=(label,value)=>`<div class="ms-line"><span>${label}</span><b>${value}</b></div>`;
const chip=(label,value,extra='')=>`<div class="ms-chip ${extra}"><span>${label}</span><b>${value}</b></div>`;
const tabs=(role,labels)=>`<div role="group" aria-label="Разделы · ${role}" class="ms-toggle">${labels.map((v,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===0}">${v}</button>`).join('')}</div>`;
const sparkle=`<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M10 1c1.2 7.4 2.6 9.2 9 10.6C12.8 13 11.1 15 10 23 8.7 15 7 13 1 11.6 7.1 10.2 8.8 8.4 10 1ZM20 0c.5 3 1 3.7 4 4.3-3 .6-3.5 1.4-4 4.7-.5-3.3-1-4.1-4-4.7C19 3.7 19.5 3 20 0Z"/></svg>`;
const graph=`<div class="ms-graph" role="group" aria-label="Выработка за каждый час">${shiftFrames.map((f,i)=>`<button type="button" data-at="${i}" aria-label="${f.range}, сборка — ${f.units} шт." aria-pressed="${i===startHour}"><span>${f.units}</span><i style="height:${f.units*1.14}px"></i>${time(i+9)}</button>`).join('')}</div>`;
const roleHead=(id,name)=>`<button type="button" class="ms-role" aria-haspopup="dialog" data-prototype="${id==='01'?'worker':'lead'}"><span class="ms-icon" aria-hidden="true">${id}</span><span><small>Открыть кабинет ↗</small><b>${name}</b></span><span class="ms-time">${val('hour')}</span></button>`;
const worker=`<section class="ms-card" aria-label="Кабинет кладовщика" data-role="worker">
  ${roleHead('01','Кладовщик')}
  ${tabs('Кладовщик',['Смена','История','Выплата'])}
  <div class="ms-kpis">${chip('За смену',val('total')+' шт.') }${chip('Мой KPI',val('personal'),'ms-accent')}</div>
  <div data-panel="0">
    <div class="ms-caption">Сборка по часам <span>План · 50 шт/ч</span></div>
    ${graph}
    ${pair(val('range'),val('fact'))}
    ${pair('Начислено',val('pay'))}
  </div>
  <div data-panel="1" hidden>
    <div class="ms-caption">История смен <span>Сборка</span></div>
    ${pair('Сегодня',val('pay'))}${pair('Вчера · 311 шт.',money(311*rate))}${pair('Два дня назад · 297 шт.',money(297*rate))}
    <small>Сегодня показан итог к выбранному часу. Прошлые смены завершены.</small>
  </div>
  <div data-panel="2" hidden>
    <div class="ms-caption">Расчёт выплаты <span>К ${val('hour')}</span></div>
    ${pair('Сборка',val('total')+' × '+rate+' ₽')}${pair('Удержания','0 ₽')}${pair('К выплате',val('pay'))}
    <small>Условная ставка для примера. Каждая собранная позиция добавляет ${rate} ₽.</small>
  </div>
</section>`;
const lead=`<section class="ms-card" aria-label="Кабинет бригадира" data-role="lead">
  ${roleHead('02','Бригадир')}
  ${tabs('Бригадир',['Сводка','Бригада','Динамика'])}
  <div class="ms-kpis">${chip('На смене','4 из 4')}${chip('KPI бригады',val('team'),'ms-accent')}</div>
  <div data-panel="0">
    <div class="ms-caption">Смена <span>С 08:00</span></div>
    ${pair('Выполнили план',val('met'))}${pair('Ниже плана',val('below'))}
    <div class="ms-signal"><b>${sparkle} MindShift · ${val('trend')}</b><span>Кладовщик 01 · ${val('range')}</span>
    <strong>${val('percent')} <small>${val('delta')}</small></strong></div>
  </div>
  <div data-panel="1" hidden>
    <div class="ms-caption">Сотрудники <span>KPI с начала смены</span></div>
    ${crew.map((_,i)=>pair('Кладовщик 0'+(i+1),val('person'+i))).join('')}
  </div>
  <div data-panel="2" hidden>
    <div class="ms-caption">Кладовщик 01 <span>За час</span></div>
    <div class="ms-bars">${shiftFrames.map((f,i)=>`<button type="button" aria-pressed="${i===startHour}" data-at="${i}">${time(i+9)}<i style="--pct:${f.percent/1.1}%"></i>${f.percent}%</button>`).join('')}</div>
  </div>
</section>`;


export const shiftDemo=`<section class="shift-demo" id="shift" aria-label="Учебная смена MindShift" tabindex="-1" data-start="${startHour}">
  <div class="ms-head"><div><small>MindShift / Интерактивное демо</small><h2>Одна смена. Два кабинета.</h2></div>
    <button type="button" class="ms-reset" data-reset>Сбросить <span aria-hidden="true">↺</span></button></div>
  <div class="ms-instruction">Выберите час завершённой смены. Сравните личный результат со сводкой бригады и попробуйте начать разговор.</div>
  <div class="ms-hours" role="group" aria-label="Результат к выбранному часу">${shiftFrames.map((f,i)=>`<button type="button" data-at="${i}" aria-pressed="${i===startHour}">${time(i+9)}</button>`).join('')}</div>
  <div class="ms-switch ms-toggle" role="group" aria-label="Выбор кабинета">
    <button type="button" data-cabinet="worker" aria-pressed="true">Кладовщик</button>
    <button type="button" data-cabinet="lead" aria-pressed="false">Бригадир</button>
  </div>
  <div class="ms-roles" data-show="worker">${worker}${lead}</div>
  <div aria-live="polite" aria-atomic="true" class="pf-sr" data-status></div>
  <details class="ms-breakdown"><summary>Как посчитали показатели</summary>
    ${pair('KPI за час',val('formula'))}${pair('KPI за смену',val('summary'))}
    ${pair('Четыре сотрудника',val('command'))}${pair('Начислено',val('payout'))}
    <small>В учебной смене план одного сотрудника — 50 позиций в час. Проценты округлены до целых. Для бригады берём сумму операций всех четырёх сотрудников и общий план к выбранному часу.</small>
  </details>
  <section class="ms-chat" aria-label="Пример диалога">
    <div class="ms-chathead">${sparkle} MindShift <span>${val('range')} · KPI ${val('percent')}</span></div>
    <h3>Как начать разговор?</h3>
    <div class="ms-copy">Выберите, как сотруднику удобнее обсуждать работу. Сравните подсказки для одного и того же часа.</div>
    <div class="ms-profiles" role="group" aria-label="Предпочтения сотрудника">
      <button type="button" data-tone="0" aria-pressed="true">По фактам</button>
      <button type="button" data-tone="1" aria-pressed="false">С поддержкой</button>
    </div>
    <div class="ms-quote" data-quote aria-live="polite">«${start.lines[0]}»</div>
    <b>Что ответил сотрудник?</b>
    <div class="ms-replies">${start.replies.map(([text],i)=>`<button type="button" data-reply="${i}" aria-pressed="false">${text}</button>`).join('')}</div>
    <div class="ms-follow" aria-live="polite"><div hidden><b>Следующий шаг бригадира</b><div data-follow></div></div></div>
    <button type="button" class="ms-next" data-next>${time(12)} · Следующий час →</button>
  </section>
  <small class="ms-note">Публичная версия двух прототипов. Все данные вымышлены. Реплики подготовлены для примера и меняются по сценарию. Демо не обращается к рабочему складу или ИИ.</small>
  <script type="application/json" data-frames>${JSON.stringify(shiftFrames).replaceAll('<','\\u003c')}</script>
</section>`;
