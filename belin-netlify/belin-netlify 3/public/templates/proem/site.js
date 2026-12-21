(() => {
  'use strict';
  const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const hero=one('.hero'),menu=one('.menu'),nav=one('#links'),zoom=one('#lightbox'),photo=one('#lightbox img');
  function openMenu(on){
    nav.classList.toggle('open',on);
    menu.setAttribute('aria-expanded',String(on));
  }
  menu.addEventListener('click',()=>openMenu(!nav.classList.contains('open')));
  document.addEventListener('click',event=>{if(!menu.contains(event.target))openMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){openMenu(false);menu.focus()}});
  const compare=one('.zoom');
  function show(view){
    const src=one('img.'+view);
    photo.src=src.src;photo.alt=src.alt;
    one('.picker').hidden=view!=='room'&&view!=='before';
  }
  function select(view){
    hero.classList.toggle('old',view==='before');
    for(const button of all('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===view));
    compare.dataset.zoom=view;
    if(zoom.open)show(view);
  }
  for(const button of all('[data-view]'))button.addEventListener('click',()=>select(button.dataset.view));
  for(const button of all('[data-zoom]'))button.addEventListener('click',()=>{show(button.dataset.zoom);zoom.showModal()});
  one('.dismiss').addEventListener('click',()=>zoom.close());
  zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close()});
  select('room');

  const numbers=new Intl.NumberFormat('ru-RU',{useGrouping:'always'});
  const fmt=n=>numbers.format(n)+' ₽';
  const area=one('#area'),range=one('#range'),strip=one('#strip');
  const copy=one('#copy'),download=one('#download'),manual=one('#manual'),status=one('#status'),mail=one('[data-email]');
  const mailto=mail?.getAttribute('href');
  let summary='';
  function calculate(){
    const raw=area.value.trim(),m=Number(raw.replace(',','.'));
    const valid=/^\d{1,3}([,.]\d)?$/.test(raw)&&m>=10&&m<=300;
    const values=['work','finish'].map(k=>{
      const choices=all('[name='+k+']'),active=choices.findIndex(el=>el.checked);
      all('[data-'+k+']').forEach((el,i)=>el.hidden=i!==active);
      return choices[active];
    });
    const [work,finish]=values;
    status.textContent='';manual.hidden=true;manual.value='';
    copy.disabled=download.disabled=!valid;
    area.setAttribute('aria-invalid',String(!valid));
    one('#error').textContent=valid?'':'Введите от 10 до 300 м², не более одного знака после запятой.';
    summary='';
    const lines=all('[data-line]');
    if(!valid){
      for(const row of lines)row.textContent='—';
      one('#total').textContent='—';one('#unit').textContent='Проверьте площадь';
      if(mail){mail.href=mailto;mail.firstChild.textContent='Написать по почте ';}
      return;
    }
    const rates=[+work.value,+work.dataset.base,+finish.value,strip.checked?+strip.value:0];
    const parts=rates.map(n=>Math.round(n*Math.round(m*10)/10));
    const total=parts.reduce((a,b)=>a+b,0);
    const size=numbers.format(m)+' м²',label=el=>el.parentElement.querySelector('span').textContent;
    range.value=String(m);
    range.style.setProperty('--step',((m-10)/290)*100+'%');
    range.setAttribute('aria-valuetext',size);
    one('#unit').textContent=size+' · '+fmt(rates.reduce((a,b)=>a+b,0))+'/м²';
    lines.forEach((row,i)=>row.textContent=fmt(parts[i]));
    one('#total').textContent=fmt(total);
    summary=[one('.brand').textContent.trim()+' · '+size, label(work)+' ремонт · материалы «'+label(finish)+'»',
      ...lines.map((row,i)=>row.previousElementSibling.textContent+' — '+row.textContent+' ('+fmt(rates[i])+'/м²)'),
      'Предварительно — '+fmt(total),one('.ticket dl + p').textContent].join('\n');
    if(mail){
      mail.firstChild.textContent='Отправить расчёт по почте ';
      mail.href=mailto+'?subject='+encodeURIComponent('Ремонт · '+size)+'&body='+encodeURIComponent(summary);
    }
  }
  one('.inputs').addEventListener('input',e=>{if(e.target===range)area.value=range.value.replace('.',',');calculate()});
  calculate();
  copy.addEventListener('click',async()=>{
    if(!summary)return;
    try{await navigator.clipboard.writeText(summary);status.textContent='Расчёт скопирован.'}
    catch{manual.hidden=false;manual.value=summary;manual.focus();manual.select();status.textContent='Скопируйте выделенный текст.'}
  });
  download.addEventListener('click',()=>{
    if(!summary)return;
    if(window.self!==window.top){manual.hidden=false;manual.value=summary;status.textContent='Предпросмотр расчёта';return}
    const url=URL.createObjectURL(new Blob(['\ufeff',summary],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='remont-'+area.value+'-m2.txt';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    status.textContent='Расчёт подготовлен в формате TXT.';
  });
})();
