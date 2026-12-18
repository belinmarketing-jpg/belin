// Public, offline adaptation of the two mobile demos. Only generated shift totals
// and prepared sample lines are passed in. Nothing here signs in or sends data.
const names={worker:'Кладовщик',lead:'Бригадир'};
const sections={
  worker:['Главная','Смены','Деньги','Профиль'],
  lead:['Главная','Бригада','MindShift','Аналитика']
};
const money=value=>value.toLocaleString('ru-RU')+' ₽';
const format=n=>String(n).padStart(2,'0');
const level=value=>value<85?'bad':value>=100?'good':'warn';
const line=(a,b)=>`<div class="row"><span>${a}</span><strong>${b}</strong></div>`;
const title=(name,caption='',note='')=>`<div class="section-title"><div><h2>${name}</h2><div class="muted small">${caption}</div></div>${note?`<span class="pill">${note}</span>`:''}</div>`;
const metric=(name,value,caption,status='muted')=>`<div class="card metric"><div class="muted small">${name}</div><strong>${value}</strong><div class="small ${status}">${caption}</div></div>`;
const progress=(value,max=120)=>`<div class="progress"><div class="demo-bar" style="width:${Math.min(value,max)*100/max}%"></div></div>`;
const heading=(name,subtitle,time)=>`<header class="top"><div><div class="eyebrow">Склад · Учебная смена</div><h2 class="name">${name}</h2><div class="muted small">${subtitle}</div></div><span class="badge">${time}</span></header>`;
const card=body=>`<div class="card">${body}</div>`;
const mark=`<span class="mind-dot"></span>`;
const signIn=`<div class="loginbox">
  <div class="brand">Я</div><div class="eyebrow">Склад · Личный кабинет</div>
  <h2 class="name">Вход для сотрудника</h2>
  <div class="muted small">Демонстрационная учётная запись</div>
  <div class="demo-label">Учётная запись</div><div class="field">Кладовщик 01</div>
  <div class="demo-label">Пароль</div><div class="field" aria-label="Учебный пароль">••••••</div>
  <button class="primary" data-enter>Войти в демо</button>
  <div class="footer-note">Личные данные вводить не нужно.</div></div>`;
const previous=[311,297,315,288];
function workerView(tab,f){
  const v=f.values;
  const shifts=[f.total,...previous].map((units,i)=>({
    name:i?(18-i)+' августа':'Сегодня',hours:i?6:v.plan/50,amount:units*20,
    kpi:i?Math.round(units/3):f.personal
  }));
  const gross=shifts.reduce((a,s)=>a+s.amount,0);
  const average=Math.round(gross/shifts.length);
  const cards=shifts.map(s=>`<div class="item">
    ${line(s.name,money(s.amount))}
    <div class="row small muted"><span>${s.hours} ч · Сборка</span><strong class="${level(s.kpi)}">${s.kpi}%</strong></div>
    ${progress(s.kpi)}</div>`).join('');
  const head=heading('Кладовщик 01','Личный кабинет',v.hour);
  const breakdown=card(line('Смен в августе',shifts.length)+line('Средняя смена',money(average))+line('Начислено',money(gross))+line('Удержания','0 ₽'));
  if(tab===1)return head+title('Смены','История работы и заработка','Август')+`<div class="list">${cards}</div>`;
  if(tab===2)return head+`<div class="card demo-hero"><div class="muted small">Расчёт к выплате за август</div>
    <div class="money">${money(gross)}</div><div class="small good">С учётом текущей смены</div></div>`+
    title('Сегодня','Начисления к '+v.hour)+card(line('Сборка',v.total+' × 20 ₽')+line('За смену',v.pay))+
    title('Удержания','За учебный период','0 ₽')+card('Удержаний нет')+title('Разбивка','Как формируется сумма')+breakdown;
  if(tab===3)return head+card(line('Объект','Учебный склад')+line('Участок','Сборка')+line('Роль','Кладовщик')+line('Статус','На смене'))+
    title('О приложении')+card('Здесь можно проверить историю смен, начисления и удержания. Все данные вымышлены.')+
    '<button class="ghost" data-leave>Выйти из кабинета</button>';
  return head+`<div class="card demo-hero"><div class="muted small">Заработано в августе</div>
    <div class="money">${money(gross)}</div><div class="row small"><span class="muted">Расчётная сумма</span><span class="good">+${v.pay} сегодня</span></div></div>
    <div class="grid">${metric('Смен',shifts.length,'в августе')+metric('Средняя смена',money(average),'за смену')+
      metric('Эффективность',v.personal,'с начала смены',level(f.personal))+metric('Удержания','0 ₽','за месяц')}</div>
    ${title('Последние смены','Динамика результата','5 смен')}<div class="list">${cards}</div>
    ${title('По операциям','С начала смены')+card(line('Сборка',v.period)+progress(f.personal))}
    ${title('Цель месяца')+card(line('До 40 000 ₽',money(40000-gross))+progress(gross,40000))}
    <div class="footer-note">Тариф и цель условные. Текущая смена учтена к ${v.hour}.</div>`;
}
const members=[
  {count:5,errors:0,history:previous.map(n=>Math.round(n/3)),area:'Сборка · Зона А'},
  {count:14,errors:0,history:[102,96,98,104],area:'Сборка · Зона Б',question:'На каких ячейках сегодня ушло больше времени? Давай проверим, есть ли очередь.'},
  {count:27,errors:0,history:[105,106,108,103],area:'Сборка · Зона В',question:'Есть удобный способ быстрее находить позиции? Если хочешь, покажи его на следующей планёрке.'},
  {count:3,errors:1,history:[93,90],area:'Сборка · Зона Г',question:'Какие обозначения на стеллажах вызывают вопросы? Можем пройти первый ряд вместе.'}
];
function teamAt(f,tone){
  return members.map((m,i)=>{
    const pct=parseInt(f.values['person'+i],10);
    return {...m,i,name:'Кладовщик '+format(i+1),pct,last:[pct,...m.history],question:m.question||f.lines[tone],
      status:m.count<5?'Новичок':pct<100?'Ниже плана':'В плане'};
  });
}
function roster(list,session){
  return `<div class="list">${list.map(e=>`<button class="item" data-employee="${e.i}">
    <span class="employee-head"><span><strong>${e.name}</strong><span class="login">${e.area}</span></span>
    <strong class="${level(e.pct)}">${e.pct}%</strong></span>
    <span class="chips"><span class="chip ${e.pct<100?'yellow':'green'}">${e.status}</span>
    <span class="chip">Смены · ${e.count}</span><span class="chip">Ошибки · ${e.errors}</span>
    ${session.talks.has(e.i)?'<span class="chip green">Разговор отмечен</span>':''}
    ${session.goals.has(e.i)?'<span class="chip">Цель выбрана</span>':''}</span></button>`).join('')}</div>`;
}
function suggestion(e,session,caption){
  return `<div class="card mind"><div class="mind-title">${mark}<strong>${caption}</strong></div>
    <p class="recommend">«${e.question}»</p>
    <button class="action" data-employee="${e.i}">${e.name} · ${session.talks.has(e.i)?'Итоги разговора':'Открыть карточку'} →</button></div>`;
}
function leadView(tab,f,team,session){
  const v=f.values;
  const head=heading('Кабинет бригадира','Смена 18 августа',v.hour);
  const active=team.length;
  const count=team.filter(e=>e.count<5).length;
  const errors=team.reduce((a,e)=>a+e.errors,0);
  if(tab===1)return head+title('Все сотрудники','Нажмите на карточку','Сегодня')+roster(team,session);
  if(tab===2)return head+title('MindShift','Как начать разговор')+team.map(e=>suggestion(e,session,e.name+' · '+e.pct+'%')).join('');
  if(tab===3)return head+title('Аналитика бригады','Показатели к '+v.hour)+
    card(line('Средний KPI',v.team)+progress(f.team)+line('Доля в плане',v.met*100/active+'%')+progress(v.met,active)+line('Доля ниже плана',v.below*100/active+'%')+progress(v.below,active))+
    title('По операциям')+card(line('Сборка',v.teamTotal+' из '+v.plan*active)+progress(f.team))+
    title('За последний час',v.range)+card(line('Кладовщик 01',v.percent)+line('Собрано',v.fact)+line('Динамика',v.delta))+
    title('Работа с командой')+card(line('Разговоры',session.talks.size)+line('Цели на смену',session.goals.size));
  return head+`<div class="card demo-hero row"><div class="metric"><div class="muted small">Сегодня на смене</div><strong>${active} / ${active}</strong></div>
    <div class="metric right"><div class="muted small">Средний KPI</div><strong>${v.team}</strong><span class="small ${level(f.team)}">${v.teamTotal} позиций</span></div></div>
    <div class="grid">${metric('В плане',v.met,'от 100%','good')+metric('Ниже плана',v.below,'меньше 100%','bad')+
      metric('Новички',count,'до 5 смен','warn')+metric('Ошибки',errors,'за смену')}</div>
    ${title('MindShift сегодня','Что требует внимания')}
    ${suggestion(team[0],session,v.trend+' · '+v.percent)}
    ${suggestion(team[3],session,'Адаптация новичка')}
    ${title('Бригада','Результат с начала смены',active+' человека')+roster(team,session)}`;
}
const goals=['Разобрать маршрут','Проверить терминал','Сверить маркировку'];
function employeeSheet(e,session){
  const done=session.talks.has(e.i),goal=session.goals.get(e.i);
  const stat=(label,value)=>`<div class="statbox"><span class="muted small">${label}</span><strong>${value}</strong></div>`;
  return `<section class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="${e.name}">
    <div class="row"><div><h2>${e.name}</h2><div class="login">${e.area}</div></div>
      <button class="close" data-back aria-label="Закрыть карточку">×</button></div>
    <div class="statline">${stat('KPI сегодня',e.pct+'%')+stat('Смены',e.count)+stat('Ошибки',e.errors)+stat('Статус',e.status)}</div>
    ${card(`<h3>${e.last.length===5?'Последние 5 смен':'История смен'}</h3>${e.last.map((pct,i)=>`<div class="row small"><span>${i?18-i+' авг.':'Сегодня'}</span><div class="history">${progress(pct)}</div><strong>${pct}%</strong></div>`).join('')}`)}
    <div class="card mind"><div class="mind-title">${mark}<strong>MindShift</strong></div>
      <p class="recommend">«${e.question}»</p>
      <button class="action" data-talk aria-pressed="${done}">${done?'✓ Разговор отмечен':'Отметить разговор'}</button>
      <label class="demo-label" for="ms-goal">Цель на смену</label>
      <select id="ms-goal"><option value="">Выбрать цель</option>${goals.map((name,i)=>`<option value="${i}" ${goal===i?'selected':''}>${name}</option>`).join('')}</select>
      <div class="footer-note" role="status">${goal==null?'Изменения видны только в этом демо.':'Цель добавлена в сводку бригады.'}</div>
    </div>
  </div></section>`;
}
export function createSession(){return {signedIn:false,talks:new Set(),goals:new Map()}}
export function renderCabinet(role,tab,frame,tone,session){
  if(role==='worker'&&!session.signedIn)return `<div class="app welcome">${signIn}</div>`;
  const content=role==='worker'?workerView(tab,frame):leadView(tab,frame,teamAt(frame,tone),session);
  return `<div class="app" tabindex="0">${content}</div>
    <nav class="nav" aria-label="Навигация по кабинету">${sections[role].map((name,i)=>`<button data-screen="${i}" aria-pressed="${tab===i}">${name}</button>`).join('')}</nav>`;
}


// The viewer can sit above either the case reader or the standalone case.
// Keep all actions in the session that belongs to the underlying sample shift.
export function openCabinet(role,frame,tone,session,onClose){
  if(!Object.hasOwn(names,role))return;
  const dialog=document.createElement('dialog');
  dialog.className='ms-product';
  dialog.innerHTML=`<div class="ms-preview">
    <aside><span>BELIN / Складской SaaS</span><strong>MindShift</strong><p>Учебная смена к ${frame.values.hour}.<br>Оба кабинета работают на вымышленных данных.</p></aside>
    <div class="ms-device">
      <div class="ms-tools"><div role="group" aria-label="Сменить кабинет">
        <button data-side="worker">Кладовщик</button><button data-side="lead">Бригадир</button>
      </div><button class="close" data-exit aria-label="Закрыть кабинет" autofocus>×</button></div>
      <div class="ms-surface"></div>
    </div></div>`;
  const surface=dialog.querySelector('.ms-surface');
  const device=dialog.querySelector('.ms-device');
  const team=teamAt(frame,tone);
  let tab=0,employee=null,returnTo=null;
  function paint(focus){
    dialog.setAttribute('aria-label','MindShift · '+names[role]);
    for(const button of dialog.querySelectorAll('[data-side]')){
      button.setAttribute('aria-pressed',String(button.dataset.side===role));
    }
    surface.innerHTML=renderCabinet(role,tab,frame,tone,session);
    if(focus)dialog.querySelector(focus)?.focus({preventScroll:true});
  }
  function showEmployee(index,opener){
    employee=team[index];returnTo=opener;
    device.insertAdjacentHTML('beforeend',employeeSheet(employee,session));
    for(const el of device.querySelectorAll('.ms-tools,.ms-surface'))el.inert=true;
    device.querySelector('[data-back]').focus({preventScroll:true});
  }
  function back(){
    const scroll=surface.querySelector('.app').scrollTop;
    device.querySelector('.overlay').remove();
    for(const el of device.querySelectorAll('.ms-tools,.ms-surface'))el.inert=false;
    const linkIndex=Array.from(surface.querySelectorAll('[data-employee]')).indexOf(returnTo);
    employee=null;returnTo=null;
    paint();
    surface.querySelector('.app').scrollTop=scroll;
    surface.querySelectorAll('[data-employee]')[linkIndex]?.focus({preventScroll:true});
  }
  dialog.addEventListener('change',ev=>{
    if(!employee||ev.target.id!=='ms-goal')return;
    if(ev.target.value==='')session.goals.delete(employee.i);
    else session.goals.set(employee.i,Number(ev.target.value));
    dialog.querySelector('[role=status]').textContent=ev.target.value===''?'Цель снята.':'Цель добавлена в сводку бригады.';
  });
  dialog.addEventListener('click',ev=>{
    if(ev.target===dialog){dialog.close();return}
    if(ev.target.classList.contains('overlay')){back();return}
    const button=ev.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if('exit' in d)dialog.close();
    else if(d.side){role=d.side;tab=0;paint()}
    else if('enter' in d||'leave' in d){
      session.signedIn='enter' in d;tab=0;
      paint(session.signedIn?'.app':'[data-enter]');
    }else if(d.screen!==undefined){tab=Number(d.screen);paint('[data-screen="'+tab+'"]')}
    else if(d.employee!==undefined)showEmployee(Number(d.employee),button);
    else if('back' in d)back();
    else if('talk' in d&&employee){
      const id=employee.i;
      if(session.talks.has(id))session.talks.delete(id);
      else session.talks.add(id);
      button.setAttribute('aria-pressed',String(session.talks.has(id)));
      button.textContent=session.talks.has(id)?'✓ Разговор отмечен':'Отметить разговор';
    }
  });
  dialog.addEventListener('cancel',e=>{if(employee){e.preventDefault();back()}});
  dialog.addEventListener('close',()=>{dialog.remove();onClose?.()},{once:true});
  paint();
  document.body.append(dialog);
  dialog.showModal();
}
