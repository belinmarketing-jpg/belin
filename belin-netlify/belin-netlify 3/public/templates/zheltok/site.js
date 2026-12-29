(()=>{
 const rows=[...document.querySelectorAll('article')], guests=document.querySelector('#guests');
 const result=document.querySelector('#result'),save=document.querySelector('#save'),clear=document.querySelector('#clear');
 const money=k=>(k/100).toLocaleString('ru-RU',{minimumFractionDigits:k%100?2:0})+' ₽';
 function calc(){
   let total=0;
   const lines=[];
   for(const row of rows){
     const n=Number(row.querySelector('output').value);
     const [minus,plus]=row.querySelectorAll('button');
     minus.disabled=n===0;plus.disabled=n===20;
     if(!n)continue;
     const cost=n*Number(row.dataset.price)*100;
     total+=cost;
     lines.push(row.querySelector('h3').textContent+' × '+n+' · '+money(cost));
   }
   clear.disabled=!total;save.disabled=true;
   const g=guests.valueAsNumber;
   if(!guests.validity.valid||!Number.isInteger(g)){result.textContent='Укажите целое число гостей от 1 до '+guests.max+'.';return}
   if(!total){result.textContent='Пока стол пуст. Добавьте что-нибудь из меню.';return}
   const part=Math.floor(total/g),rest=total%g;
   lines.push('Итого '+money(total),'Гостей — '+g);
   if(rest)lines.push((g-rest)+' × '+money(part),rest+' × '+money(part+1));
   else lines.push('С каждого '+money(part));
   result.replaceChildren(...lines.map(line=>{const el=document.createElement('div');el.textContent=line;return el}));
   save.disabled=false;
   return lines.join('\n');
 }
 rows.forEach(row=>row.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
   const out=row.querySelector('output');
   out.value=Math.min(20,Math.max(0,Number(out.value)+(i?1:-1)));
   calc();
 }));
 guests.oninput=calc;
 clear.onclick=()=>{rows.forEach(row=>row.querySelector('output').value=0);calc()};
 save.onclick=()=>{
   const list=calc();if(!list)return;
   const a=document.createElement('a');
   const title=document.querySelector('header b').textContent+' · '+document.querySelector('.hero small').textContent;
   a.href=URL.createObjectURL(new Blob([title+'\n'+list+'\nСписок для обсуждения. Заказ не отправлен.'],{type:'text/plain;charset=utf-8'}));
   a.download='menu.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 calc();
})();
