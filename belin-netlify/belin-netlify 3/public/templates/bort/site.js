(()=>{
  'use strict';
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const {company,city,sample,mover,presets,trucks}=JSON.parse($('#settings').textContent);
  const el=(tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;return a};
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const ranges={length:'Длина',width:'Ширина',height:'Высота',weight:'Вес',pieces:'Количество предметов',hours:'Часов на переезд',crew:'Грузчиков',km:'Пробег за городом'};
  const fields=Object.keys(ranges),cargo=fields.slice(0,5);
  const menu=$('#menu'),links=$('#links'),email=$('#email'),recipient=email?.getAttribute('href');
  function expand(v){links.classList.toggle('open',v);menu.setAttribute('aria-expanded',String(v))}
  menu.addEventListener('click',()=>expand(menu.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){expand(false);menu.focus()}});
  let plan='',preferred='';

  // Try rows and columns, including a change of orientation between rows. Keep the load upright.
  function pack(t,v){
    for(const swap of [false,true]){
      const across=swap?t.width:t.length,deep=swap?t.length:t.width;
      const n=Math.floor(across/v.length),m=Math.floor(across/v.width);
      for(let rows=Math.min(Math.floor(deep/v.width),n?Math.ceil(v.pieces/n):0);rows>=0;rows--){
        const left=Math.max(0,v.pieces-rows*n);
        if(left&&(!m||rows*v.width+Math.ceil(left/m)*v.length>deep))continue;
        const boxes=[];
        function add(k,a,b,start,num){
          for(let j=0;j<num;j++){
            const x=j%k*a,y=start+Math.floor(j/k)*b;
            boxes.push(swap?[y,x,b,a]:[x,y,a,b]);
          }
        }
        add(n,v.length,v.width,0,v.pieces-left);
        add(m,v.width,v.length,rows*v.width,left);
        return boxes;
      }
    }
    return [];
  }
  function evaluate(t,v){
    const boxes=pack(t,v);
    const heavy=v.pieces*v.weight-t.capacity,high=v.height-t.height;
    const issues=[];
    if(high>0)issues.push('не хватает '+high+' см высоты');
    if(heavy>0)issues.push('перевес '+heavy+' кг');
    if(!boxes.length)issues.push(v.pieces===1?'не подходит по длине или ширине':'груз не помещается в один слой');
    const billed=Math.max(t.minimum,v.hours);
    const ride=billed*t.rate,hands=v.crew*v.hours*mover,extra=t.km*v.km;
    return {t,boxes,issues,ride,hands,extra,billed,total:ride+hands+extra};
  }
  function draw(q,v){
    const {t,boxes}=q;
    const plane=$('#map');
    const ratio=t.length/t.width;
    const w=Math.min(323,166*ratio),h=w/ratio,scale=w/t.length;
    const x=(404-w-48)/2,y=(204-h)/2;
    const slots=boxes.map(([l,b,a,c])=>{
      const dx=l*scale,dy=b*scale,sw=a*scale,sh=c*scale;
      const gap=Math.min(1.5,sw/6,sh/6);
      return '<rect x="'+(dx+gap)+'" y="'+(dy+gap)+'" width="'+(sw-2*gap)+'" height="'+(sh-2*gap)+'" rx="'+Math.min(4,gap*3)+'" fill="var(--accent)"/>'+
        (sw>=12&&sh>=12?'<path stroke="#ffc193" stroke-width="'+Math.min(7,sw*.13)+'" d="M'+(dx+sw/2)+' '+(dy+gap)+'v'+(sh-2*gap)+'"/>':'');
    }).join('');
    plane.innerHTML=`<svg aria-hidden="true" viewBox="0 0 404 204">
      <g transform="translate(${x} ${y})">
       <g fill="var(--ink)">${[w*.08,w+14].map(l=>`<rect x="${l}" width="28" height="13" y="-7" rx="4"/><rect x="${l}" width="28" height="13" y="${h-6}" rx="4"/>`).join('')}</g>
       <path fill="var(--sky)" stroke="var(--ink)" stroke-width="2.5" d="M${w+5} 2h20q20 0 23 ${h*.21}v${h*.58}q-3 ${h*.21} -23 ${h*.21}h-20Z"/>
       <path fill="var(--ink)" d="M${w+24} 10q14 0 16 ${h*.14}v${h*.72-20}q-2 ${h*.14} -16 ${h*.14}Z"/>
       <rect width="${w}" height="${h}" fill="#fffdf7" stroke="var(--ink)" stroke-width="3" rx="4"/>
       <path d="M1 ${h*.5}H${w-1}" stroke="#c6c8c8" stroke-dasharray="4 4"/>
       ${slots}
      </g></svg>`;
    plane.setAttribute('aria-label',`${t.name}, ${t.length} на ${t.width} см. В один слой помещается ${v.pieces} шт.`);
    $('#size').textContent=`Кузов ${t.length} × ${t.width} × ${t.height} см`;
    $('#mass').textContent=`${v.pieces} шт. · ${v.pieces*v.weight} из ${t.capacity} кг`;
  }

  const options=trucks.map(t=>{
    const b=el('button','');b.type='button';b.dataset.model=t.id;
    b.append(el('strong',t.id.toUpperCase()),el('span',''));
    b.addEventListener('click',()=>{preferred=t.id;update()});
    $('#choices').append(b);return b;
  });
  function update(){
    plan='';$('#manual').value='';$('#manual').hidden=true;$('#feedback').textContent='';
    if(email)email.removeAttribute('href');
    const v={};let error='';
    for(const key of fields){
      const a=$('#'+key),n=Number(a.value);
      const invalid=!a.value.trim()||!Number.isSafeInteger(n)||n<+a.getAttribute('min')||n>+a.getAttribute('max');
      if(invalid&&!error)error=`${ranges[key]} — целое число от ${a.getAttribute('min')} до ${a.getAttribute('max')}.`;
      a.setAttribute('aria-invalid',String(invalid));v[key]=n;
    }
    for(const b of all('[data-delta]')){
      const a=$('#'+b.dataset.target);
      b.disabled=a.getAttribute('aria-invalid')==='false'&&(+b.dataset.delta<0?+a.value===+a.getAttribute('min'):+a.value===+a.getAttribute('max'));
    }
    const selected=presets.find(p=>cargo.every((k,i)=>v[k]===p[i+2]));
    for(const b of all('[data-load]'))b.setAttribute('aria-pressed',String(selected?.[0]===b.dataset.load));
    const valid=!error;
    const quotes=valid?trucks.map(t=>evaluate(t,v)):[];
    const good=quotes.filter(q=>!q.issues.length).sort((a,b)=>a.total-b.total);
    const choice=good.find(q=>q.t.id===preferred)||good[0];
    const warning=quotes.find(q=>q.t.id===preferred&&q.issues.length);
    if(warning)preferred='';
    const status=$('#status');
    status.replaceChildren();
    if(error)status.textContent=error;
    else if(!choice){
      status.append(el('strong','Нужен расчёт диспетчера'));
      for(const q of quotes)status.append(el('p',q.t.name+' — '+q.issues.join(', ')+'.'));
      status.append(el('p','Проверьте размеры и вес или уменьшите количество.'));
    }else if(warning)status.textContent=warning.t.name+' — '+warning.issues.join(', ')+'. Подобрали другую машину.';
    status.hidden=!status.textContent;
    $('#choices').hidden=!valid;
    $('#quote').hidden=$('#map').hidden=$('.legend').hidden=$('.stamp').hidden=!choice;
    $('#save').disabled=!choice;
    options.forEach((b,i)=>{
      const q=quotes[i];
      b.disabled=!q||!!q.issues.length;
      b.setAttribute('aria-pressed',String(!!q&&choice===q));
      b.querySelector('span').textContent=!q?'—':b.disabled?'Не подходит':rub(q.total);
      b.setAttribute('aria-label',q?q.t.name+' · '+(q.issues.length?q.issues.join(', '):rub(q.total)):'—');
    });
    if(!choice){$('#sum').textContent='';$('#bill').replaceChildren();return}
    const {t,total,ride,billed,hands,extra}=choice;
    draw(choice,v);
    $('#choice').textContent=t.name;
    const why=choice===good[0]?'Самый выгодный из подходящих.':'Вы выбрали эту машину. Самый выгодный вариант — '+good[0].t.name+' за '+rub(good[0].total)+'.';
    const blocked=quotes.filter(q=>q.issues.length&&q.t.length<=t.length&&q!==warning).map(q=>q.t.name+' — '+q.issues.join(', ')+'.');
    $('#reason').textContent=[why,...blocked].join(' ');
    const rows=[
      [`Машина · ${billed} ч × ${rub(t.rate)}`,ride],
      [v.crew?`Грузчики · ${v.crew} чел. × ${v.hours} ч × ${rub(mover)}`:'Без грузчиков',hands],
      [v.km?`За городом · ${v.km} км × ${rub(t.km)}`:'Только по городу',extra]
    ];
    const note=billed>v.hours?`Машина оплачивается минимум за ${billed} ч.`:'';
    const bill=$('#bill');bill.replaceChildren();
    for(const [label,cost]of rows)bill.append(el('dt',label),el('dd',rub(cost)));
    if(note)$('#reason').textContent+=' '+note;
    $('#sum').textContent=rub(total);
    plan=[company+' · '+city,`${selected?.[1]||'Груз'} · ${v.pieces} шт. по ${v.weight} кг · ${v.length} × ${v.width} × ${v.height} см`,
      `${t.name} · ${v.hours} ч · общий вес ${v.weight*v.pieces} кг`,note,...rows.map(([k,a])=>k+' — '+rub(a)),
      'Итого · '+rub(total),sample?'Пример расчёта. Заказ не оформлен.':'Уточните, пожалуйста, условия и итоговую стоимость.'].filter(Boolean).join('\n');
    if(email)email.href=recipient+'?subject='+encodeURIComponent('Запрос на перевозку')+'&body='+encodeURIComponent(plan);
  }
  const control=id=>$('#'+id);
  function example(p){
    cargo.forEach((k,i)=>{control(k).value=String(p[i+2])});preferred='';update();
  }
  for(const b of all('[data-load]'))b.addEventListener('click',()=>example(presets.find(p=>p[0]===b.dataset.load)));
  for(const key of fields)control(key).addEventListener('input',()=>{preferred='';update()});
  for(const b of all('[data-delta]'))b.addEventListener('click',()=>{
    const input=control(b.dataset.target);
    input.value=String(Math.max(+input.getAttribute('min'),Math.min(+input.getAttribute('max'),Math.round(Number(input.value)||0)+Number(b.dataset.delta))));
    preferred='';update();
  });
  for(const link of all('[data-car]'))link.addEventListener('click',()=>{preferred=link.dataset.car;update()});
  $('#reset').addEventListener('click',()=>{
    $('#hours').value='2';$('#crew').value='2';$('#km').value='0';example(presets[0]);
  });
  $('#save').addEventListener('click',()=>{
    if(!plan)return;
    const box=$('#manual');
    if(window.top!==window.self){
      box.hidden=false;box.value=plan;box.focus();box.select();
      $('#feedback').textContent='Скопируйте текст расчёта.';return;
    }
    const url=URL.createObjectURL(new Blob(['\ufeff'+plan],{type:'text/plain;charset=utf-8'}));
    const a=el('a','');a.href=url;a.download='pereezd.txt';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    $('#feedback').textContent='Расчёт подготовлен. Заказ не оформлен.';
  });
  update();
})();
