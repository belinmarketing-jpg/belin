(() => {
  'use strict';
  const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const cfg=JSON.parse(one('#settings').textContent);
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const label=n=>n===1?'колесо':'колеса';
  const menu=one('.toggle'),nav=one('#nav'),decoder=one('#decoder'),code=one('#code');
  const balance=one('#balance'),keep=one('#keep'),save=one('#save'),copy=one('#copy');
  const manual=one('#manual'),notice=one('#notice'),mini=one('.mini'),send=one('#send');
  const email=send?.getAttribute('href');
  const radio=name=>all(`[name="${name}"]`).find(item=>item.checked)?.value;
  const choose=(name,value)=>all(`[name="${name}"]`).forEach(item=>item.checked=item.value===String(value));
  let qty=4,months=cfg.months,extraBalance=false,summary='';
  const range=diameter=>cfg.book.find(b=>b.min<=diameter&&b.max>=diameter);

  function toggle(open){
    menu.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('open',open);
  }
  menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
  });

  // One size can be given as a diameter or read from a full tyre marking.
  // Never guess a diameter from width, profile, load index or a second tyre.
  function readSize(raw){
    const value=raw.trim().toUpperCase().replaceAll('Р','R');
    const match=value.match(/^(?:([1-4]\d{2})\s*\/\s*([1-9]\d)\s*Z?R\s*|R\s*)?(\d{2})(?:\s*(?:C|LT))?(?:\s+\d{2,3}(?:\/\d{2,3})?[A-Z](?:\s+XL)?)?$/);
    if(!match||!range(Number(match[3])))return null;
    return {diameter:Number(match[3]),prefix:match[1]?match[1]+' / '+match[2]+' R':'R'};
  }
  const feedback=one('#feedback');
  function decode(commit=false){
    const result=readSize(code.value),diameter=result?.diameter;
    one('#pattern').textContent=result?.prefix||'205 / 55 R';
    one('.marking mark').textContent=diameter||16;
    const invalid=!diameter&&(commit||!!code.value.trim());
    code.setAttribute('aria-invalid',String(invalid));
    feedback.textContent=diameter?`Диаметр диска — ${diameter}″. Примените R${diameter} для расчёта.`:
      invalid?'Проверьте маркировку. Введите один размер от R13 до R22, например R16.':'Поддерживаем диаметры от R13 до R22.';
    if(!commit)return;
    if(!diameter){code.focus();return}
    choose('diameter',diameter);
    calculate();
    decoder.close();
    one('#calc').scrollIntoView({block:'start'});
    one(`[name="diameter"][value="${diameter}"]`).focus({preventScroll:true});
  }
  for(const btn of all('[data-help]'))btn.addEventListener('click',()=>{
    code.value='';decode();decoder.showModal();code.focus();
  });
  one('.dismiss').addEventListener('click',()=>decoder.close());
  decoder.addEventListener('click',e=>{if(e.target===decoder)decoder.close()});
  one('#apply-size').addEventListener('click',()=>decode(true));
  code.addEventListener('input',()=>decode());
  code.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();decode(true)}});

  function miniTotal(){
    mini.hidden=!summary||one('#calc').getBoundingClientRect().top>40||
      one('#estimate').getBoundingClientRect().top<innerHeight-35;
  }
  function calculate(){
    const diameter=Number(radio('diameter')),rate=range(diameter);
    const fit=radio('mode')==='fit',special=fit&&radio('type')==='runflat';
    one('#rubber').hidden=!fit;
    balance.disabled=fit;
    balance.checked=fit||extraBalance;
    one('#balance-info').textContent=fit?'Входит в замену шин':rub(rate.balance)+' за колесо';
    one('#period').hidden=!keep.checked;
    one('#keep-info').textContent=rub(rate.keep)+' в месяц за колесо';
    one('#rate').textContent='R'+diameter+' · '+rub(rate.keep);
    one('#add-storage').firstChild.textContent=keep.checked?'Хранение в расчёте ':'Добавить хранение ';
    one('#qty').textContent=qty;
    one('#months').textContent=months;
    for(const button of all('[data-step]')){
      const n=button.dataset.step==='qty'?qty:months;
      button.disabled=Number(button.getAttribute('value'))<0?n<=1:n>=(button.dataset.step==='qty'?4:12);
    }

    const lines=[['Снятие и установка',rate.lift]];
    if(fit)lines.push(['Шиномонтаж',rate.fit]);
    if(special&&cfg.runflat)lines.push(['Доплата за RunFlat',cfg.runflat]);
    if(balance.checked)lines.push(['Балансировка',rate.balance]);
    if(keep.checked)lines.push(['Хранение',rate.keep,months]);
    const spec=[`R${diameter}`,qty+' '+label(qty),fit?(special?'Шины RunFlat':'Обычные шины'):'Колёса в сборе'].join(' · ');
    const report=[cfg.company+' · '+spec];
    const list=one('#items');
    list.replaceChildren();
    let total=0;
    for(const [title,unit,period] of lines){
      const amount=unit*qty*(period||1);
      const detail=rub(unit)+' × '+qty+(period?' × '+period+' мес.':'');
      const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      const info=document.createElement('small');
      dt.textContent=title;info.textContent=detail;dt.append(info);dd.textContent=rub(amount);
      box.append(dt,dd);list.append(box);
      total+=amount;
      report.push(title+' · '+detail+' = '+rub(amount));
    }
    one('#spec').textContent=spec;
    one('#total').textContent=rub(total);
    mini.querySelector('b').textContent=rub(total);
    summary=[...report,'Итого — '+rub(total),cfg.sample?'Демонстрационный расчёт. Запись не создана.':'Предварительный расчёт. Уточните цену и время у мастера.'].join('\n');
    if(send){
      send.href=email+'?subject='+encodeURIComponent(cfg.company+' · Шиномонтаж R'+diameter)+'&body='+encodeURIComponent(summary);
      send.hidden=false;
    }
    copy.disabled=save.disabled=false;
    manual.hidden=true;manual.value='';notice.textContent='';
    miniTotal();
  }
  for(const button of all('[data-step]'))button.addEventListener('click',()=>{
    const step=Number(button.getAttribute('value'));
    if(button.dataset.step==='qty')qty=Math.max(1,Math.min(4,qty+step));
    else months=Math.max(1,Math.min(12,months+step));
    calculate();
  });
  for(const input of all('.settings input'))input.addEventListener('change',()=>{
    if(input===balance&&!balance.disabled)extraBalance=balance.checked;
    calculate();
  });
  one('#reset').addEventListener('click',()=>{
    qty=4;months=cfg.months;extraBalance=false;keep.checked=false;
    choose('diameter',cfg.diameter);choose('mode','fit');choose('type','regular');
    calculate();notice.textContent='Начальные настройки восстановлены.';
  });
  let activeTab='fit';
  function prices(mode){
    activeTab=mode;
    for(const btn of all('[data-tab]'))btn.setAttribute('aria-pressed',String(btn.dataset.tab===mode));
    for(const p of all('[data-explain]'))p.hidden=p.dataset.explain!==mode;
    for(const b of cfg.book)one(`[data-tag="${b.min}"]`).textContent=rub(b.lift+(mode==='fit'?b.fit+b.balance:0));
    one('#surcharge').textContent=mode==='fit'?
      `За монтаж одной шины RunFlat дополнительно ${rub(cfg.runflat)}.`:'Базовая цена без балансировки. Её можно добавить в расчёте.';
  }
  for(const btn of all('[data-tab]'))btn.addEventListener('click',()=>prices(btn.dataset.tab));
  for(const link of all('[data-band]'))link.addEventListener('click',()=>{
    const min=Number(link.dataset.band);
    if(range(Number(radio('diameter'))).min!==min)choose('diameter',min);
    choose('mode',activeTab);
    calculate();
  });
  one('#add-storage').addEventListener('click',()=>{keep.checked=true;calculate()});
  function fallback(text){
    manual.hidden=false;manual.value=text;manual.focus();manual.select();
    notice.textContent='Скопируйте выделенный текст.';
  }
  copy.addEventListener('click',async()=>{
    const text=summary;
    try{await navigator.clipboard.writeText(text);notice.textContent='Расчёт скопирован.'}
    catch{fallback(text)}
  });
  save.addEventListener('click',()=>{
    if(window.top!==window.self)return fallback(summary);
    const href=URL.createObjectURL(new Blob(['\ufeff',summary],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=href;a.download='shinomontazh.txt';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),3000);
    notice.textContent='Расчёт подготовлен в формате TXT.';
  });
  window.addEventListener('scroll',miniTotal,{passive:true});
  window.addEventListener('resize',miniTotal);
  window.addEventListener('pageshow',calculate);
  calculate();
})();
