(() => {
  'use strict';
  const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const {menu,sample,company,offset}=JSON.parse(one('#settings').textContent);
  const dialog=one('#visit'),next=one('#next'),team=one('#step1'),email=one('#email');
  const recipient=email?.getAttribute('href');
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const duration=n=>[n>=60?Math.floor(n/60)+' ч':'',n%60?n%60+' мин':''].filter(Boolean).join(' ');
  const pad=n=>String(n).padStart(2,'0');
  const clock=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const dateLabel=(date,options)=>date.toLocaleDateString('ru-RU',{...options,timeZone:'UTC'});
  const el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
  const toggle=one('.toggle'),nav=one('#nav');
  function setNav(open){
    nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.addEventListener('click',()=>setNav(!nav.classList.contains('open')));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))setNav(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setNav(false);toggle.focus()}});
  const picks=new Map(),masters=new Map();
  let active=menu[0].id,step=0,week=[],day=0,slot=null,plan='',anchor='';
  const categories=()=>menu.filter(g=>picks.has(g.id));
  const services=()=>categories().map(g=>picks.get(g.id));
  const sum=key=>services().reduce((n,s)=>n+s[key],0);
  const nowLocal=()=>new Date(Date.now()+offset*3600000).toISOString().slice(0,10);

  // At most three procedures. Try each order once, with contiguous appointments.
  function orders(list){
    if(list.length<2)return [list];
    return list.flatMap((first,i)=>orders(list.filter((_,j)=>i!==j)).map(rest=>[first,...rest]));
  }
  function fit(sequence,weekday,start){
    let t=start;
    const steps=[];
    for(const g of sequence){
      const service=picks.get(g.id),end=t+service.min;
      const person=g.people.find(p=>(!masters.get(g.id)||masters.get(g.id)===p.id)&&
        p.days.includes(weekday)&&p.shifts.some(([a,b])=>t>=a&&end<=b));
      if(!person)return;
      steps.push({start:t,end,service,person});t=end;
    }
    return {start,end:t,steps};
  }
  function schedule(preserve){
    const preferred=week[day]?.date.getTime();
    const previousStart=preserve?slot?.start:null;
    anchor=nowLocal();
    const base=Date.parse(anchor+'T00:00:00Z'),variants=orders(categories());
    week=Array.from({length:7},(_,i)=>{
      const date=new Date(base+(i+1)*86400000);
      const weekday=String(date.getUTCDay()||7),slots=[];
      for(let t=0;t<1440;t+=15){
        for(const order of variants){
          const result=fit(order,weekday,t);
          if(result){slots.push(result);break}
        }
      }
      return {date,slots};
    });
    day=week.findIndex(d=>d.date.getTime()===preferred&&d.slots.length);
    if(day<0)day=Math.max(0,week.findIndex(d=>d.slots.length));
    slot=week[day].slots.find(s=>s.start===previousStart)||null;
    const days=one('#days');days.replaceChildren();
    week.forEach(({date,slots},i)=>{
      const button=el('button','');button.type='button';
      button.append(el('small',dateLabel(date,{weekday:'short'})),el('b',date.getUTCDate()));
      button.setAttribute('aria-label',dateLabel(date,{weekday:'long',day:'numeric',month:'long'})+(slots.length?'':' · нет времени'));
      if(!slots.length)button.classList.add('unavailable');
      button.addEventListener('click',()=>{day=i;slot=null;paintTimes();buttons()});days.append(button);
    });
    paintTimes();
  }
  function paintTimes(){
    const today=week[day];
    all('#days button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(day===i)));
    one('#date').textContent=dateLabel(today.date,{day:'numeric',month:'long'})+' · начало визита';
    const box=one('#slots');box.replaceChildren();
    for(const choice of today.slots){
      const btn=el('button',clock(choice.start));btn.type='button';btn.setAttribute('aria-pressed',String(choice===slot));
      btn.addEventListener('click',()=>{
        slot=choice;
        all('#slots button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
        buttons();
      });
      box.append(btn);
    }
    one('#empty').textContent=today.slots.length?'':week.some(d=>d.slots.length)?
      'В этот день в графике нет подходящего интервала. Выберите другую дату или смените мастера.':
      'В ближайшие семь дней все услуги подряд не помещаются в график. Измените выбор мастеров или уберите одну из процедур.';
    one('#flexible').hidden=today.slots.length>0||![...masters.values()].some(Boolean);
  }
  one('#flexible').addEventListener('click',()=>{masters.clear();schedule();buttons()});
  function summary(){
    const date=dateLabel(week[day].date,{day:'numeric',month:'long',year:'numeric'});
    const when=date+' · '+clock(slot.start)+'–'+clock(slot.end);
    one('#when').textContent=when;
    const list=one('#timeline');list.replaceChildren();
    const text=[company+' · '+when];
    for(const {start,end,service,person} of slot.steps){
      const li=el('li',''),range=clock(start)+'–'+clock(end);
      const portrait=el('img','');portrait.src=person.img;portrait.alt='';
      const info=el('div','');
      info.append(el('small',range+' · '+person.name),el('strong',service.name));
      li.append(portrait,info,el('b',rub(service.price)));list.append(li);
      text.push(range+' · '+person.name+' · '+service.name+' · '+rub(service.price));
    }
    plan=[...text,'Итого — '+rub(sum('price'))+' · '+duration(sum('min')),
      sample?'Демонстрация. Запись не создана.':'Визит требует подтверждения администратора.'].join('\n');
    if(email)email.setAttribute('href',recipient+'?subject='+encodeURIComponent('План визита · '+company)+'&body='+encodeURIComponent(plan));
    one('#notice').textContent='';one('#manual').hidden=true;one('#manual').value='';
  }
  function buttons(){
    next.disabled=!picks.size||(step===2&&!slot);
    const interval=step>=2&&slot?clock(slot.start)+'–'+clock(slot.end)+' · ':'';
    one('#duration').textContent=picks.size?interval+duration(sum('min')):'Выберите услугу';
    one('#total').textContent=rub(sum('price'));
    next.querySelector('span').textContent=['Выбрать мастера','Подобрать время','Посмотреть план','Скачать план'][step];
  }
  function refresh(){
    all('[data-tab]').forEach(btn=>{
      btn.setAttribute('aria-pressed',String(btn.dataset.tab===active));
      btn.querySelector('i').hidden=!picks.has(btn.dataset.tab);
    });
    for(const group of all('[data-choices]')){
      group.hidden=group.dataset.choices!==active;
      const chosen=picks.get(group.dataset.choices)?.id;
      for(const b of group.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(b.dataset.pick===chosen));
    }
    for(const group of team.querySelectorAll('[data-staff]')){
      group.hidden=!picks.has(group.dataset.staff);
      for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.master===(masters.get(group.dataset.staff)||'')));
    }
    buttons();
  }
  function page(n){
    const keepTime=step===3&&anchor===nowLocal();
    step=n;
    one('#back').disabled=n===0;
    one('#number').textContent='Шаг '+(n+1)+' из 4';
    one('.progress div').style.width=(n+1)*25+'%';
    one('#step-title').textContent=['Услуги','Мастера','Дата и время','Ваш визит'][n];
    for(let i=0;i<4;i++)one('#step'+i).hidden=n!==i;
    if(n===2)schedule(keepTime);
    if(n===3)summary();
    refresh();
    one('.body').scrollTop=0;one('#step-title').focus({preventScroll:true});
  }
  const getGroup=id=>menu.find(g=>g.id===id);
  for(const btn of all('[data-plan]'))btn.addEventListener('click',()=>{
    const {plan:group,service,person}=btn.dataset;
    if(group)active=group;
    if(person)masters.set(active,person);
    if(service)picks.set(active,getGroup(active).services.find(s=>s.id===service));
    dialog.showModal();page(0);
  });
  for(const btn of all('[data-tab]'))btn.addEventListener('click',()=>{active=btn.dataset.tab;refresh()});
  for(const btn of all('[data-pick]'))btn.addEventListener('click',()=>{
    const id=btn.dataset.pick;
    if(picks.get(active)?.id===id)picks.delete(active);
    else picks.set(active,getGroup(active).services.find(s=>s.id===id));
    refresh();
  });
  for(const btn of all('[data-master]'))btn.addEventListener('click',()=>{
    masters.set(btn.closest('[data-staff]').dataset.staff,btn.dataset.master);refresh();
  });
  one('#back').addEventListener('click',()=>{if(step)page(step-1)});
  one('#close').addEventListener('click',()=>dialog.close());
  one('#reset').addEventListener('click',()=>{
    picks.clear();masters.clear();active=menu[0].id;slot=null;week=[];day=0;page(0);
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  function current(){
    if(anchor===nowLocal())return true;
    page(2);one('#empty').textContent='Дата изменилась. Выберите время заново.';return false;
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dialog.open&&step>=2)current()});
  email?.addEventListener('click',e=>{if(!current())e.preventDefault()});
  function save(content,type,name){
    if(window.top!==window.self){
      const box=one('#manual');box.hidden=false;box.value=plan;box.focus();box.select();
      one('#notice').textContent='Скопируйте текст плана.';return;
    }
    const href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
    const a=el('a','');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),3000);
    one('#notice').textContent='Файл подготовлен. Запись не создана.';
  }
  next.addEventListener('click',()=>{
    if(next.disabled||(step>=2&&!current()))return;
    if(step===3)save('\ufeff'+plan,'text/plain','visit.txt');
    else page(step+1);
  });

  // Plain, tentative iCalendar event. No attendees, requests or notifications.
  const utc=date=>date.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const escapeValue=s=>s.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g,'\\$&');
  function fold(line){
    let row='',bytes=0;
    for(const ch of line){
      const n=new TextEncoder().encode(ch).length;
      if(bytes+n>75){row+='\r\n ';bytes=1}
      row+=ch;bytes+=n;
    }
    return row;
  }
  one('#calendar').addEventListener('click',()=>{
    if(!slot||!current())return;
    const at=m=>utc(new Date(week[day].date.getTime()+(m-60*offset)*60000));
    const event=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BELIN//Visit planner//RU','BEGIN:VEVENT',
      'UID:'+crypto.randomUUID()+'@belin.su','DTSTAMP:'+utc(new Date()),'DTSTART:'+at(slot.start),'DTEND:'+at(slot.end),
      'STATUS:TENTATIVE','TRANSP:TRANSPARENT','SUMMARY:'+escapeValue(company+(sample?' · Пример визита':' · Ожидается подтверждение')),
      'DESCRIPTION:'+escapeValue(plan),'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
    save(event,'text/calendar','visit.ics');
  });
})();
