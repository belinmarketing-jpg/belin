(()=>{
 const q=s=>document.querySelector(s),tools=[...document.querySelectorAll('.strip button')],list=q('#tool'),days=q('#days'),save=q('#save'),result=q('#result');
 const {threshold,discount}=q('#rent').dataset;
 const rub=v=>v.toLocaleString('ru-RU')+' ₽';
 function calc(){
  const index=list.selectedIndex,{price,bond,desc}=tools[index].dataset,title=list.selectedOptions[0].textContent;
  tools.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  const photo=q('#photo');
  photo.src=tools[index].firstElementChild.src;photo.alt=title;
  q('#pos').textContent='0'+(index+1)+' / 04';q('#title').textContent=title;q('#rate').textContent=rub(+price)+' / сутки';q('#desc').textContent=desc;
  result.replaceChildren();save.disabled=true;save.onclick=null;
  if(!days.validity.valid){result.textContent='Укажите целое число суток от 1 до 31.';return}
  const n=days.valueAsNumber,raw=n*price,cut=n>=+threshold?Math.round(raw*discount/100):0;
  const lines=[document.title,title,desc,'Суток — '+n,'В сутки — '+rub(+price)];
  for(const [name,value] of [['По тарифу',raw],['Скидка',cut],['Прокат за весь срок',raw-cut],['Возвратный залог',+bond],['При выдаче',raw-cut+Number(bond)]]){
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=rub(value);row.append(name,b);result.append(row);lines.push(name+' — '+b.textContent)
  }
  save.disabled=false;
  save.onclick=()=>{const a=document.createElement('a');a.download='prokat.txt';a.href=URL.createObjectURL(new Blob([[...lines,'Расчёт без бронирования.',q('#rules p').textContent].join('\n')],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 }
 tools.forEach((b,i)=>b.onclick=()=>{list.selectedIndex=i;calc()});
 document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{days.value=b.dataset.days;calc()});
 list.onchange=days.oninput=calc;calc();
})();
