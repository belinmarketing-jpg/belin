(()=>{
  'use strict';
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const models=[
    ['Кухня','Американский орех','walnut','Фасады без ручек сохраняют непрерывный рисунок шпона. Для острова подобрали рейки в тон и скруглили торец со стороны прохода.',[320,240,60],[150,200,45],[600,320,85],172000,2],
    ['Шкаф','Натуральный дуб','wardrobe','Закрытые секции для длинной одежды и открытая ниша с выдвижными ящиками. Верхние полки оставили для сезонных вещей.',[240,250,60],[75,150,35],[480,320,90],122000,1],
    ['Тумба','Тёмный орех','console','Подвесные модули освобождают пол. Непрерывная линия фасадов скрывает ящики и провода.',[200,45,42],[60,30,30],[400,90,75],46000,2],
    ['Детская','Светлый дуб','room','Шкафы над спальным местом и боковой стеллаж для книг. Примерьте размеры системы хранения без кровати и стола.',[300,240,45],[230,185,30],[460,300,75],131000,1],
    ['Ванная','Рельефный орех','vanity','Подвесная тумба с фактурным фасадом. Верхняя секция оставляет место для коммуникаций, нижняя вмещает запас полотенец.',[120,55,50],[55,40,35],[240,95,70],38500,2]
  ].map(([title,material,file,description,dims,min,max,base,finish])=>({title,material,file,description,dims,min,max,base,finish}));
  const finishes=[['Эмаль',1,'#eee8dc','#d5cbbd'],['Светлый дуб',1.22,'#d7b487','#b18250'],['Орех',1.38,'#915d3a','#4e2c1b']];
  const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
  const nav=$('#nav'),burger=$('#burger');
  function menu(open){nav.classList.toggle('open',open);burger.setAttribute('aria-expanded',String(open))}
  burger.addEventListener('click',()=>menu(!nav.classList.contains('open')));
  const detail=$('#detail'),markers=$('#markers');
  function hide(){
    detail.hidden=true;
    all('[data-info]').forEach(b=>b.setAttribute('aria-expanded','false'));
  }
  all('[data-info]').forEach(b=>b.addEventListener('click',()=>{
    const active=b.getAttribute('aria-expanded')==='true';
    hide();if(active)return;
    const wood=b.dataset.info==='wood';
    b.setAttribute('aria-expanded','true');
    detail.querySelector('b').textContent=wood?'Шпон ореха':'Реечный фасад';
    detail.querySelector('p').textContent=wood?'Вертикальный рисунок переходит с дверцы на дверцу. Открывание нажатием.':'Закруглённый торец острова собран из узких реек. У прохода нет острого угла.';
    detail.className=wood?'near-wood':'near-island';detail.hidden=false;
  }));
  detail.querySelector('button').addEventListener('click',hide);
  document.addEventListener('click',e=>{if(!burger.contains(e.target))menu(false);if(!markers.contains(e.target))hide()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){hide();menu(false)}});
  let slide=0;
  function show(n){
    hide();slide=(n+models.length)%models.length;
    const model=models[slide],file='media/'+model.file;
    markers.hidden=slide!==0;
    $('.hero').classList.toggle('alternate',!!slide);
    $('.hero source').srcset=file+(slide?'':'-s')+'.webp';
    $('#scene').src=file+'.webp';
    $('#scene').alt=model.title+' · '+model.material;
    $('#current').textContent='0'+(slide+1);
    $('#caption').textContent=model.title+' · '+model.material;
  }
  all('[data-slide]').forEach(b=>b.addEventListener('click',()=>show(slide+Number(b.dataset.slide))));
  const inputs=['width','height','depth'].map(id=>$('#'+id)),finishButtons=all('[data-finish]');
  const names=['Ширина','Высота','Глубина'];
  let selected=0,finish=2,inside=false,plan='';
  const canvas=$('#drawing');
  // Front elevation in centimetres, with a receding side to show depth.
  function draw(w,h,d){
    const dx=d*.45,dy=d*.31,k=Math.min(466/(w+dx),321/(h+dy));
    const x=(600-(w+dx)*k)/2,y=(432-(h+dy)*k)/2+dy*k;
    const [, ,light,dark]=finishes[finish];
    const gap=Math.min(2,1.9/k);
    const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    const parts=[`<defs><linearGradient id="grain" x2="95%" y2="30%"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
      <pattern id="veneer" width="13" height="100" patternUnits="userSpaceOnUse"><path d="M1 0Q-1 48 1 100M5 0Q9 28 6 50T5 100M10 0Q12 30 10 100" fill="none" stroke="#3b2416" stroke-opacity="${finish ? .13 : 0}" stroke-width=".58"/></pattern></defs>
      <g transform="translate(${x} ${y}) scale(${k})" stroke="#433325" stroke-width="${.75/k}" stroke-linejoin="round">
      <path d="M0 0l${dx} ${-dy}h${w}L${w} 0Z" fill="${light}"/>
      <path d="M${w} 0l${dx} ${-dy}v${h}l${-dx} ${dy}Z" fill="${dark}"/>`];
    function run(left,top,width,height,n,drawer=false){
      const size=width/n;
      for(let i=0;i<n;i++){
        const a=left+size*i;
        parts.push(rect(a,top,size,height,inside?'#f4e3c9':'url(#grain)'));
        if(!inside){
          parts.push(rect(a,top,size,height,'url(#veneer)'));
          if(drawer)parts.push(rect(a,top+height/2-gap/2,size,gap,'#4e3729'));
        }else{
          const shelves=Math.max(2,Math.round(height/38));
          for(let j=1;j<shelves;j++)parts.push(rect(a,top+j*height/shelves,size,gap,dark));
        }
      }
    }
    const n=Math.max(2,Math.round(w/53));
    if(selected===0){
      run(0,0,w,h-149,n);
      run(0,h-88,w,88,n,true);
      parts.push(rect(-1,h-90,w+2,3,'#e5d7bc'));
    }else if(selected===3){
      run(0,0,w,h*.28,n);
      run(w*.76,h*.28,w*.24,h*.72,Math.max(1,Math.round(w*.24/55)));
      run(0,h-38,w*.76,38,n-1);
    }else run(0,0,w,h,n,selected!==1);
    const endY=y+h*k,endX=x+w*k;
    parts.push(`</g><g stroke="#796b59" fill="none"><path d="M${x} ${endY+17}H${endX}m0 -5v10M${x} ${endY+12}v10M${x-17} ${y}V${endY}m-5 0h10M${x-22} ${y}h10"/></g>
      <g fill="#4a3c2b" font-size="18" text-anchor="middle">
        <text x="${(x+endX)/2}" y="${endY+41}">${w} см</text>
        <text transform="translate(${x-30},${(y+endY)/2}) rotate(-90)">${h} см</text>
        <text x="${endX+dx*k-9}" y="${y-dy*k-12}">${d} см</text>
      </g>`);
    canvas.innerHTML=parts.join('');
    canvas.setAttribute('aria-label',`${models[selected].title} · ${w} на ${h} на ${d} см · ${inside?'полки':finishes[finish][0]}`);
  }
  function update(){
    const m=models[selected],values=inputs.map(i=>i.valueAsNumber);
    const bad=values.findIndex((v,i)=>!Number.isInteger(v)||v<m.min[i]||v>m.max[i]);
    inputs.forEach((v,i)=>v.setAttribute('aria-invalid',String(i===bad)));
    $('#hint').textContent=bad<0?'':names[bad]+' — от '+m.min[bad]+' до '+m.max[bad]+' см, целое число.';
    $('#feedback').textContent='';
    for(const id of ['apply','save','inside'])$('#'+id).disabled=bad>=0;
    finishButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===finish)));
    $('#inside').setAttribute('aria-pressed',String(inside));
    $('#inside').textContent=inside?'Показать фасады':'Заглянуть внутрь';
    $('#model').textContent=m.title+' · '+finishes[finish][0];
    canvas.style.opacity=bad<0?'1':'.2';
    if(bad>=0){
      plan='';$('#fee').textContent='';$('#price').textContent='—';$('#dimensions').textContent='Уточните размеры';$('#includes').textContent='';return;
    }
    draw(...values);
    const [w,h,d]=values,[W,H,D]=m.dims;
    const body=Math.round(m.base*w/W*(.4+.6*h/H)*(.65+.35*d/D)*finishes[finish][1]/100)*100;
    const installation=Math.round(body*.1/100)*100;
    const fee=$('#mount').checked?installation:0;
    $('#dimensions').textContent=values.join(' × ')+' см';
    $('#fee').textContent='+'+rub(installation);
    $('#price').textContent=rub(body+fee);
    $('#includes').textContent='Мебель с фурнитурой — '+rub(body)+'. '+(fee?'Монтаж включён.':'Без монтажа.')+' Доставка и техника отдельно.';
    plan=[m.title+' · '+values.join(' × ')+' см','Фасады · '+finishes[finish][0],'Мебель · '+rub(body),fee?'Монтаж · '+rub(fee):'Без монтажа','Предварительно · '+rub(body+fee)].join('\n');
  }
  function setup(n){
    selected=n;inside=false;
    const model=models[n];finish=model.finish;
    $('#kind').value=String(n);
    inputs.forEach((field,i)=>{field.min=model.min[i];field.max=model.max[i];field.value=model.dims[i]});
    update();
  }
  setup(0);
  $('#kind').addEventListener('change',e=>setup(Number(e.target.value)));
  inputs.forEach(el=>el.addEventListener('input',update));
  $('#mount').addEventListener('change',update);
  $('#inside').addEventListener('click',()=>{inside=!inside;update()});
  finishButtons.forEach((b,i)=>b.addEventListener('click',()=>{finish=i;update()}));
  $('#start').addEventListener('click',()=>{if(slide!==selected)setup(slide)});
  $('#save').addEventListener('click',()=>{
    if(!plan)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeffСЛОЙ · Демонстрационный расчёт\n'+plan+'\nБез доставки, техники, острова и сантехники. Сумму уточняют после замера.'],{type:'text/plain;charset=utf-8'}));
    a.download='sloy.txt';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    $('#feedback').textContent='Расчёт подготовлен для скачивания.';
  });
  const photo=$('#photo'),request=$('#request'),lead=$('#lead');
  let active=0;
  all('[data-photo]').forEach((b,i)=>b.addEventListener('click',()=>{
    active=i;
    const img=photo.querySelector('img');img.src=b.querySelector('img').src;img.alt=b.querySelector('img').alt;
    $('#photo-title').textContent=models[i].title+' · '+models[i].material;
    photo.querySelector('p').textContent=models[i].description;photo.showModal();
  }));
  $('#configure').addEventListener('click',()=>{
    photo.close();setup(active);$('#estimate').scrollIntoView();$('#kind').focus({preventScroll:true});
  });
  all('[data-request]').forEach(b=>b.addEventListener('click',()=>{
    $('#request-title').textContent=b.dataset.request;
    lead.reset();lead.querySelector('output').textContent='';
    $('#project').hidden=!plan||b.dataset.request!=='Запись на замер';$('#project').textContent=plan;
    request.showModal();
  }));
  lead.addEventListener('submit',e=>{e.preventDefault();lead.querySelector('output').textContent='Демо-заявка проверена. Запись на замер не создаётся.'});
  for(const dialog of [photo,request]){
    dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    });
  }
})();
