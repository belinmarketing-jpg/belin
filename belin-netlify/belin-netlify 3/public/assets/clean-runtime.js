(()=>{
  'use strict';
  const config=JSON.parse(document.getElementById('clean-config').textContent);
  const $=selector=>document.querySelector(selector), $$=selector=>[...document.querySelectorAll(selector)];
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  $('#year').textContent=new Date().getFullYear();
  const burger=$('#burger'),nav=$('#navlinks'),tour=$('#tour-kind');
  function menu(open){
    nav.classList.toggle('open',open);burger.setAttribute('aria-expanded',String(open));
    if(!tour)burger.textContent=open?'×':'☰';
  }
  burger.addEventListener('click',()=>menu(!nav.classList.contains('open')));
  document.addEventListener('click',e=>{if(!burger.contains(e.target))menu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);burger.focus()}});
  const base=config.basePrice,rates={regular:base/50,deep:base*1.9/50,repair:base*2.6/50},minimum={regular:base,deep:base*1.8,repair:base*2.4};
  const type=$('#type'),area=$('#area'),rooms=$('#rooms'),bill=$('#breakdown');
  const label=el=>el.selectedOptions?.[0]?.textContent||el.querySelector('option[value="'+el.value+'"]')?.textContent;
  function calculate(){
    const kind=type.value,meters=Number(area.value);
    const main=Math.round(Math.max(minimum[kind],meters*rates[kind]));
    const lines=[[label(type)+' · '+meters+' м²',main]];
    const count=Math.max(0,Number(rooms.value)-2)*200;
    if(count)lines.push(['Доплата за комнаты',count]);
    const options=$$('[data-extra]').filter(x=>x.checked);
    for(const input of options)lines.push([input.dataset.extra||input.parentElement.textContent.split('+')[0].trim(),+input.value]);
    const total=lines.reduce((sum,[,n])=>sum+n,0);
    $('#areaValue').textContent=meters+' м²';
    $('#price').textContent=rub(total);
    if(bill){
      const level=['regular','deep','repair'].indexOf(kind);
      tour.selectedIndex=level;
      $$('[data-level]').forEach(li=>li.hidden=Number(li.dataset.level)>level);
      bill.replaceChildren();
      for(const [name,n] of lines){
        const row=document.createElement('div'),b=document.createElement('b');
        b.textContent=rub(n);row.append(name,b);bill.append(row);
      }
    }
    return [label(type)+' · '+meters+' м² · '+label(rooms),...lines.slice(1).map(([name,n])=>name+' +'+rub(n)),'Предварительно — '+rub(total)].join('\n');
  }
  for(const field of [type,rooms,area,...$$('[data-extra]')])field.addEventListener('input',calculate);
  const select=kind=>{type.value=kind;calculate()};
  $$('[data-kind]').forEach(link=>link.addEventListener('click',()=>select(link.dataset.kind)));
  tour?.addEventListener('change',()=>select(tour.value));
  $$('[data-room]').forEach(tab=>tab.addEventListener('click',()=>{
    const active=tab.dataset.room;
    $$('[data-room]').forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
    $$('[data-list],[data-room-image]').forEach(el=>el.hidden=(el.dataset.list||el.dataset.roomImage)!==active);
  }));
  $('#reset')?.addEventListener('click',()=>{
    rooms.value='1';area.value='50';$$('[data-extra]').forEach(input=>input.checked=false);select('regular');
  });
  calculate();
  const modal=$('#modalback'),form=$('#orderForm'),status=$('#formStatus');
  let previousFocus;
  function close(){
    if(modal.close)modal.close();
    else{modal.classList.remove('open');document.body.style.overflow='';previousFocus?.focus()}
  }
  function open(){
    previousFocus=document.activeElement;
    if(modal.showModal)modal.showModal();
    else{modal.classList.add('open');document.body.style.overflow='hidden'}
    status.textContent='';form.elements.name.focus();
  }
  $$('[data-modal]').forEach(button=>button.addEventListener('click',open));
  $('#calcOrder').addEventListener('click',()=>{form.elements.details.value=calculate();open()});
  $('#closeModal').addEventListener('click',close);
  modal.addEventListener('click',event=>{
    if(event.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(!modal.close||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
  });
  const policy=$('#policy-note');
  if(policy)form.querySelector('a').addEventListener('click',e=>{e.preventDefault();policy.hidden=!policy.hidden});
  document.addEventListener('keydown',event=>{
    if(modal.showModal||!modal.classList.contains('open'))return;
    if(event.key==='Escape')close();
    if(event.key==='Tab'){const fields=[...modal.querySelectorAll('button,input:not([name="website"]),textarea,a')].filter(x=>!x.disabled);const first=fields[0],last=fields.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(config.preview){status.textContent='Предпросмотр · форма заполнена. Данные не отправлены.';return}
    const button=form.querySelector('[type="submit"]');button.disabled=true;status.textContent='Отправляем…';
    try{
      const response=await fetch('/api/platform/sites/'+encodeURIComponent(config.slug)+'/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:form.elements.name.value,contact:form.elements.contact.value,message:form.elements.details.value,website:form.elements.website.value,consent:form.elements.consent.checked,policyVersion:config.policyVersion})});
      const result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось отправить заявку');
      status.textContent='Заявка отправлена. Мы свяжемся с вами.';form.reset();
    }catch(error){status.textContent=error.message||'Ошибка связи. Попробуйте ещё раз.'}finally{button.disabled=false}
  });
})();
