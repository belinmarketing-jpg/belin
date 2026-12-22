(()=>{
  'use strict';
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const {company,city,address,items,people,offset,sample}=JSON.parse($('#settings').textContent);
  const el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const label=(d,options)=>d.toLocaleDateString('ru-RU',{timeZone:'UTC',...options});
  const toggle=$('#toggle'),nav=$('#nav');
  function openMenu(open){nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))}
  toggle.addEventListener('click',()=>openMenu(toggle.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))openMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){openMenu(false);toggle.focus()}});

  const forms=[0,1].map(i=>({service:$('#service'+i),person:$('#person'+i),extra:$('#extra'+i)}));
  const service=id=>items.find(s=>s.id===id);
  const email=$('#email'),recipient=email?.getAttribute('href');
  const tabs=all('[data-period]');
  let count=2,guests,week,day,slot,pair=0,today,plan='';
  const period=t=>t<720?0:t<1020?1:2;
  const localDay=()=>Math.floor((Date.now()+offset*3600000)/86400000);
  function guest({service:choice,person,extra}){
    const cuts=[service(choice.value)];
    if(choice.value!=='beard'&&extra.checked)cuts.push(service('beard'));
    return {name:cuts.map(i=>i.name).join(' + '),mins:cuts.reduce((v,i)=>v+i.mins,0),
      price:cuts.reduce((v,i)=>v+i.price,0),selected:person.value};
  }

  // Each assignment must fit in a single working interval per guest.
  function schedule(weekday){
    const work=people.filter(p=>p.days.includes(String(weekday)));
    if(work.length<count)return [];
    const slots=[];
    const start=Math.min(...work.map(p=>p.shifts[0][0]));
    const end=Math.max(...work.map(p=>p.shifts.at(-1)[1]));
    for(let t=start;t<end;t+=15){
      const available=guests.map(g=>work.filter(p=>(!g.selected||p.id===g.selected)&&
        p.shifts.some(([a,b])=>t>=a&&t+g.mins<=b)));
      const variants=[];
      for(const first of available[0]){
        if(count===1)variants.push([first]);
        else for(const second of available[1])if(second!==first)variants.push([first,second]);
      }
      if(variants.length)slots.push({start:t,variants});
    }
    return slots;
  }
  function selectTime(index,value){
    day=index;slot=value;pair=0;
    all('#days button').forEach((b,i)=>b.setAttribute('aria-pressed',String(day===i)));
    const times=week[day].times;
    const active=slot?period(slot.start):-1;
    tabs.forEach((b,i)=>{
      b.disabled=!times.some(s=>period(s.start)===i);
      b.setAttribute('aria-pressed',String(i===active));
    });
    const panel=$('#times');panel.replaceChildren();
    for(const s of times.filter(s=>period(s.start)===active)){
      const button=el('button',time(s.start));
      button.setAttribute('aria-pressed',String(s===slot));
      button.addEventListener('click',()=>{
        slot=s;pair=0;
        all('#times button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        receipt();
      });
      panel.append(button);
    }
    $('#periods').hidden=!slot;
    $('#empty').hidden=!!slot;
    $('#soon').disabled=!slot;
    $('#flexible').hidden=!!slot||!guests.some(g=>g.selected);
    $('#empty').textContent=slot?'':'На этой неделе нет подходящего времени. Измените услуги или выбор барберов.';
    receipt();
  }
  function refresh(keep=true){
    const previous=keep?slot?.start:null;
    const preferred=keep?week?.[day]?.date.getTime():null;
    today=localDay();
    $('[data-guest="1"]').hidden=count===1;
    all('[data-count]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.count===count)));
    $('#explain').textContent=count===2?'Два барбера начинают одновременно. Каждый работает со своим гостем.':'Выберите услугу и барбера для одного гостя.';
    if(count===2&&forms[0].person.value&&forms[0].person.value===forms[1].person.value)forms[1].person.value='';
    forms.forEach(({service,extra},i)=>{
      if(service.value==='beard')extra.checked=false;
      extra.closest('label').hidden=service.value==='beard';
      const other=forms[1-i].person.value;
      for(const opt of all('#person'+i+' option'))opt.disabled=count===2&&!!other&&other===opt.value;
    });
    guests=forms.slice(0,count).map(guest);
    const days=$('#days');days.replaceChildren();
    week=Array.from({length:7},(_,i)=>{
      const date=new Date((today+i+1)*86400000);
      const times=schedule(date.getUTCDay()||7);
      const b=el('button','');
      b.append(el('span',label(date,{weekday:'short'})),el('b',date.getUTCDate()));
      b.disabled=!times.length;
      b.setAttribute('aria-label',label(date,{weekday:'long',day:'numeric',month:'long'})+(b.disabled?' · нет времени':''));
      b.addEventListener('click',()=>selectTime(i,times.find(s=>s.start===slot?.start)||times[0]));
      days.append(b);return {date,times};
    });
    let index=week.findIndex(d=>d.date.getTime()===preferred&&d.times.length);
    if(index<0)index=Math.max(0,week.findIndex(d=>d.times.length));
    const {times}=week[index];
    selectTime(index,times.find(s=>s.start===previous)||times[0]);
  }
  function receipt(){
    const total=rub(guests.reduce((n,g)=>n+g.price,0));
    const length=Math.max(...guests.map(g=>g.mins));
    const date=label(week[day].date,{day:'numeric',month:'long',year:'numeric'});
    const range=slot?time(slot.start)+' – '+time(slot.start+length):'Уточните время';
    $('#date').textContent=slot?date+' · '+city:'Время не выбрано';
    $('#range').textContent=range;
    $('#total').textContent=total;
    $('#feedback').textContent='';$('#manual').hidden=true;$('#manual').value='';
    const lines=[company+' · '+city,address,date+' · '+range,''];
    const details=$('#details');details.replaceChildren();
    guests.forEach((g,i)=>{
      const person=slot?.variants[pair][i],li=el('li',''),info=el('div','');
      const who='Гость '+(i+1)+(person?' · '+person.name:'');
      const until=(slot?time(slot.start)+' – '+time(slot.start+g.mins)+' · ':'')+g.mins+' мин';
      info.append(el('strong',who),el('b',rub(g.price)));
      li.append(info,el('p',g.name),el('small',until));
      if(slot){
        const track=el('div',''),bar=el('i','');track.className='track';
        bar.style.width=g.mins/length*100+'%';track.append(bar);li.append(track);
      }
      details.append(li);
      lines.push(who,g.name+' · '+rub(g.price),until,'');
    });
    const variants=slot?.variants.length||0;
    $('#switchPair').hidden=variants<2;
    $('#switchPair').textContent=(count===2?'Другая пара':'Другой барбер')+' · '+(pair+1)+' из '+variants+' →';
    const diff=count===2?Math.abs(guests[0].mins-guests[1].mins):0;
    const joint='Весь визит · '+length+' мин';
    const note=count===2?(diff?'Гость '+(guests[0].mins<length?1:2)+' закончит на '+diff+' мин раньше.':'Оба гостя закончат одновременно.'):'';
    $('#joint').textContent=joint;
    if(note)$('#joint').append(el('p',note));
    lines.push(joint,note,'Итого · '+total,sample?'Пример визита. Бронь не создана.':'Подтвердите, пожалуйста, возможность записи.');
    plan=slot?lines.filter(Boolean).join('\n'):'';
    if(email){
      email.hidden=!slot;
      if(slot)email.href=recipient+'?subject='+encodeURIComponent('Запрос на запись · '+date)+'&body='+encodeURIComponent(plan);
      else email.removeAttribute('href');
    }
    $('#download').disabled=$('#calendar').disabled=!slot;
  }
  all('[data-count]').forEach(b=>b.addEventListener('click',()=>{count=+b.dataset.count;refresh()}));
  all('.settings select,.extra input').forEach(e=>e.addEventListener('change',()=>refresh()));
  all('[data-service]').forEach(a=>a.addEventListener('click',()=>{
    forms[0].service.value=a.dataset.service;forms[0].extra.checked=false;refresh();
  }));
  all('[data-person]').forEach(a=>a.addEventListener('click',()=>{forms[0].person.value=a.dataset.person;refresh()}));
  $('#double').addEventListener('click',()=>{count=2;refresh()});
  tabs.forEach((b,i)=>b.addEventListener('click',()=>selectTime(day,week[day].times.find(s=>period(s.start)===i))));
  $('#switchPair').addEventListener('click',()=>{if(slot){pair=(pair+1)%slot.variants.length;receipt()}});
  $('#soon').addEventListener('click',()=>refresh(false));
  $('#flexible').addEventListener('click',()=>{forms.forEach(f=>f.person.value='');refresh(false)});
  $('#reset').addEventListener('click',()=>{
    count=2;forms.forEach((f,i)=>{f.person.value='';f.service.value=i?'short':'crop';f.extra.checked=false});
    refresh(false);$('#visit').scrollIntoView();
  });
  function current(){
    if(today===localDay())return !!slot;
    refresh(false);$('#feedback').textContent='Наступил новый день. Проверьте обновлённый план.';return false;
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)current()});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  email?.addEventListener('click',e=>{if(!current())e.preventDefault()});
  function save(content,type,name){
    if(window.top!==window.self){
      const box=$('#manual');box.hidden=false;box.value=plan;box.focus();box.select();
      $('#feedback').textContent='Скопируйте текст плана.';return;
    }
    const href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
    const a=el('a','');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),3000);
    $('#feedback').textContent='Файл подготовлен. Бронь не создана.';
  }
  $('#download').addEventListener('click',()=>{if(current())save('\ufeff'+plan,'text/plain','visit.txt')});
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
  $('#calendar').addEventListener('click',()=>{
    if(!slot||!current())return;
    const at=m=>utc(new Date(week[day].date.getTime()+(m-60*offset)*60000));
    const event=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BELIN//Visit planner//RU','BEGIN:VEVENT',
      'UID:'+crypto.randomUUID()+'@belin.su','DTSTAMP:'+utc(new Date()),'DTSTART:'+at(slot.start),'DTEND:'+at(slot.start+Math.max(...guests.map(g=>g.mins))),
      'STATUS:TENTATIVE','TRANSP:TRANSPARENT','SUMMARY:'+escapeValue(company+(sample?' · Пример визита':' · Ожидается подтверждение')),
      'DESCRIPTION:'+escapeValue(plan),'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
    save(event,'text/calendar','visit.ics');
  });
  refresh(false);
})();
