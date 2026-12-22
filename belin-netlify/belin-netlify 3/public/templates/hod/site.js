(() => {
  'use strict';
  const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const {book,begin,close,offset,regular,company,sample}=JSON.parse(one('#settings').textContent);
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const duration=m=>[m>=60?Math.floor(m/60)+' ч':'',m%60?m%60+' мин':''].filter(Boolean).join(' ');
  const pad=n=>String(n).padStart(2,'0');
  const clock=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const jobs=all('[name=job]'),types=all('[name=car]'),own=one('#own');
  const day=one('#day'),time=one('#time'),notice=one('#notice'),manual=one('#manual'),mini=one('.mini');
  const save=one('#save'),copy=one('#copy'),clear=one('#clear'),send=one('#send'),address=send?.getAttribute('href');
  const baseNote=one('.services .sub').textContent;
  const menu=one('.toggle'),nav=one('#nav');
  const choice=(value,label)=>{const el=document.createElement('option');el.value=value;el.textContent=label;return el};
  let car=0,summary='',currentDay='';
  const pick=key=>jobs.find(box=>box.value===key);

  function toggle(open){
    menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);
  }
  menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});

  function estimate(ids){
    const unique=new Set(ids.flatMap(key=>key==='regular'?regular:[key]));
    const lines=[...unique].map(id=>book[car].jobs[id]);
    const sum=k=>lines.reduce((total,row)=>total+row[k],0);
    const parts=own.checked?0:sum('parts'),labour=sum('labour');
    return {lines,labour,parts,total:labour+parts,minutes:sum('minutes')};
  }
  function selectCar(i){
    car=i;
    types.forEach((radio,j)=>radio.checked=j===car);
    for(const img of all('[data-car]'))img.hidden=Number(img.dataset.car)!==car;
    one('#count').textContent=pad(car+1)+' / '+pad(book.length);
    one('#model').textContent=book[car].label;
    calculate();
  }
  for(const arrow of all('[data-shift]'))arrow.addEventListener('click',()=>selectCar((car+book.length+Number(arrow.dataset.shift))%book.length));
  types.forEach((box,i)=>box.addEventListener('change',()=>{if(box.checked)selectCar(i)}));
  for(const tile of all('[data-tile]')){
    const id=tile.dataset.tile,dialog=one('#detail-'+id),add=dialog.querySelector('[data-add]');
    const control=pick(add.dataset.add);
    tile.addEventListener('click',()=>{
      add.firstChild.textContent=control.checked||control.disabled?'К вашему плану ':'Добавить в план ';
      dialog.showModal();
    });
    dialog.querySelector('.dismiss').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    add.addEventListener('click',()=>{
      if(!control.disabled)control.checked=true;
      dialog.close();calculate();
      one('#plan').scrollIntoView({block:'start'});
      (control.disabled?pick('regular'):control).focus({preventScroll:true});
    });
  }

  // Build tentative visit times in the workshop's time zone, never in the past.
  function days(){
    const now=new Date(Date.now()+offset*3600000);
    const iso=now.toISOString().slice(0,10);
    if(iso===currentDay)return;
    const prev=day.value;
    currentDay=iso;
    const fmt=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'});
    const choices=[choice('','Выберите день')];
    for(let i=1;i<=7;i++){
      const when=new Date(now.valueOf()+86400000*i);
      choices.push(choice(when.toISOString().slice(0,10),fmt.format(when)));
    }
    day.replaceChildren(...choices);
    day.value=choices.some(el=>el.value===prev)?prev:'';
  }
  function schedule(minutes){
    days();
    const previous=time.value,slots=[];
    if(minutes)for(let start=begin*60;start+minutes<=close*60;start+=30)slots.push(String(start));
    day.disabled=!slots.length;
    time.disabled=day.disabled||!day.value;
    if(day.disabled)day.value='';
    time.replaceChildren(choice('','Выберите время'),...slots.map(t=>choice(t,clock(+t))));
    const stale=previous&&!slots.includes(previous);
    time.value=time.disabled||stale?'':previous;
    const isSet=!!day.value&&!!time.value;
    const interval=isSet?`${day.options[day.selectedIndex].textContent} · ${clock(+time.value)}–${clock(+time.value+minutes)}`:'';
    one('#window').hidden=!interval;one('#range').textContent=interval;
    one('#hint').textContent=!minutes?'Сначала выберите работы.':
      !slots.length?'Работы займут больше дня. Разделите их на два визита или согласуйте срок с мастером.':
      stale?'Визит закончится после закрытия. Выберите более раннее время.':
      sample?'Пример на ближайшие семь дней. Время не бронируется.':'Укажите желаемое время. Дождитесь подтверждения мастера.';
    return interval;
  }

  function calculate(){
    const bundled=pick('regular').checked;
    for(const box of jobs){
      const key=box.value,covered=bundled&&regular.includes(key);
      box.disabled=covered;
      box.closest('.job').classList.toggle('covered',covered);
      const line=estimate([key]);
      one('[data-rate="'+key+'"]').textContent=covered?'Входит в ТО':rub(line.total);
      one('[data-info="'+key+'"]').textContent=duration(line.minutes);
    }
    for(const dialog of all('dialog')){
      const key=dialog.querySelector('[data-add]').dataset.add,id=dialog.id.slice(7);
      const cost=estimate([key]);
      one('[data-price="'+id+'"]').textContent=rub(cost.total);
      dialog.querySelector('[data-cost]').textContent=rub(cost.total)+(own.checked?' · без деталей':'');
      dialog.querySelector('[data-min]').textContent=duration(cost.minutes);
    }
    const selected=jobs.filter(b=>b.checked&&!b.disabled).map(b=>b.value);
    const bill=estimate(selected),valid=!!bill.lines.length;
    const slot=schedule(bill.minutes);
    if(sample)one('.bar .action').href=day.disabled?'#plan':'#visit';
    one('.services .sub').textContent=own.checked?(sample?'Демо · только работа':'Со своими запчастями'):baseNote;
    const rows=one('#rows');
    rows.replaceChildren();
    if(!valid)rows.textContent='Выберите работы, чтобы увидеть стоимость и длительность визита.';
    const lines=[];
    for(const item of bill.lines){
      const row=document.createElement('div'),label=document.createElement('span'),price=document.createElement('span');
      label.textContent=item.title;price.textContent=rub(item.labour+(own.checked?0:item.parts));
      row.append(label,price);rows.append(row);
      lines.push(item.title+' — '+price.textContent+' ('+duration(item.minutes)+')');
    }
    const name=book[car].label;
    one('#bill-class').textContent=name;
    for(const k of ['labour','parts','total'])one('#'+k).textContent=valid?rub(bill[k]):'—';
    if(valid&&own.checked)one('#parts').textContent='Свои · '+rub(0);
    one('#duration').textContent=valid?duration(bill.minutes):'—';
    notice.textContent='';manual.value='';manual.hidden=true;
    save.disabled=copy.disabled=!valid;clear.disabled=!valid&&!own.checked;
    mini.querySelector('b').textContent=rub(bill.total);
    summary=valid?[company+' · '+name,...lines,'','Работа — '+rub(bill.labour),
      own.checked?'Запчасти клиента':'Запчасти — '+rub(bill.parts),'Итого — '+rub(bill.total),'Длительность — '+duration(bill.minutes),
      slot?'Желаемый визит — '+slot+' ('+day.value+')':day.value?'Желаемый день — '+day.value+', время предстоит уточнить':'Время визита предстоит уточнить',
      sample?'Демонстрационный расчёт. Записи нет.':'Предварительный расчёт. Ожидаю подтверждения мастера.'].filter(Boolean).join('\n'):'';
    if(send){send.hidden=!valid;send.href=valid?address+'?subject='+encodeURIComponent('Визит в '+company)+'&body='+encodeURIComponent(summary):address}
    showMini();
  }
  function showMini(){
    mini.hidden=!summary||one('#plan').getBoundingClientRect().top>110||one('#bill').getBoundingClientRect().top<innerHeight-60;
  }
  for(const element of [...jobs,own,day,time])element.addEventListener('change',calculate);
  clear.addEventListener('click',()=>{
    for(const box of jobs)box.checked=false;
    own.checked=false;day.value='';time.value='';calculate();notice.textContent='Работы и время сброшены.';
  });
  function fallback(text){
    manual.hidden=false;manual.value=text;manual.focus();manual.select();notice.textContent='Скопируйте выделенный текст.';
  }
  copy.addEventListener('click',async()=>{
    if(!summary)return;
    const text=summary;
    try{await navigator.clipboard.writeText(text);notice.textContent='Расчёт скопирован.'}
    catch{fallback(text)}
  });
  save.addEventListener('click',()=>{
    if(!summary)return;
    if(window.top!==window.self)return fallback(summary);
    const href=URL.createObjectURL(new Blob(['\ufeff',summary],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=href;a.download='plan-vizita.txt';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
    notice.textContent='Расчёт подготовлен в формате TXT.';
  });
  window.addEventListener('scroll',showMini,{passive:true});
  window.addEventListener('resize',showMini);
  window.addEventListener('pageshow',()=>selectCar(Math.max(0,types.findIndex(el=>el.checked))));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)calculate()});
  selectCar(0);
})();
