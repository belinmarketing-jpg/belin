(()=>{
 const rooms=[...document.querySelectorAll('#rooms button')];
 const rows=[...document.querySelectorAll('.job')];
 const inputs=rows.map(r=>r.querySelector('input'));
 const state=rooms.map(()=>[0,0,0]);
 const result=document.querySelector('#result'),save=document.querySelector('#save');
 const minimum=Number(document.querySelector('#plan').dataset.min);
 const rub=x=>x.toLocaleString('ru-RU')+' ₽';
 let active=0;
 function calc(){
   const invalid=inputs.some(i=>!i.validity.valid||!Number.isInteger(i.valueAsNumber));
   save.disabled=true;
   rooms.forEach(b=>b.disabled=invalid);
   if(invalid){result.textContent='Укажите целое число от 0 до 99 для каждого вида работ.';return}
   state[active]=inputs.map(i=>i.valueAsNumber);
   const lines=[];
   let total=0;
   state.forEach((items,i)=>{
     rooms[i].classList.toggle('filled',items.some(Boolean));
     if(!items.some(Boolean))return;
     const details=[];
     let subtotal=0;
     items.forEach((qty,j)=>{
       if(!qty)return;
       const price=Number(rows[j].dataset.price);
       subtotal+=price*qty;
       details.push(rows[j].querySelector('label').firstChild.textContent+' · '+qty+' × '+rub(price));
     });
     lines.push(rooms[i].textContent+' — '+rub(subtotal),...details);
     total+=subtotal;
   });
   if(!total){result.textContent='Добавьте хотя бы один прибор для расчёта.';return}
   if(total<minimum)lines.push('До минимального заказа · '+rub(minimum-total));
   lines.push('Итого '+rub(Math.max(minimum,total)));
   result.replaceChildren(...lines.map(line=>{const el=document.createElement('div');el.textContent=line;return el}));
   save.disabled=false;
   return lines.join('\n');
 }
 rooms.forEach((room,i)=>room.onclick=()=>{
   active=i;
   inputs.forEach((input,j)=>input.value=state[i][j]);
   rooms.forEach((r,j)=>r.setAttribute('aria-pressed',String(i===j)));
   calc();
 });
 rows.forEach((row,i)=>{
   inputs[i].oninput=calc;
   row.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{
     inputs[i].value=Math.min(99,Math.max(0,Math.round(Number(inputs[i].value)||0)+(j?1:-1)));
     calc();
   });
 });
 save.onclick=()=>{
   const quote=calc();if(!quote)return;
   const a=document.createElement('a');
   const title=document.querySelector('header b').textContent+' · '+document.querySelector('.hero small').textContent;
   a.href=URL.createObjectURL(new Blob([title+'\n'+quote+'\n'+document.querySelector('aside p').textContent],{type:'text/plain;charset=utf-8'}));
   a.download='smeta.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 calc();
})();
