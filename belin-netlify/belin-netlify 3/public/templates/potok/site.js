(()=>{
 const root=document.querySelector('#visit'),result=document.querySelector('#result'),save=document.querySelector('#save'),start=document.querySelector('#start');
 const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const rub=n=>n.toLocaleString('ru-RU')+' ₽';
 function calc(){
   let price=0,duration=0;
   const jobs=[],prep=[];
   save.disabled=true;
   for(const row of root.querySelectorAll('article')){
     const [job,off]=row.querySelectorAll('input');
     off.disabled=!job.checked;
     if(!job.checked){off.checked=false;continue}
     const fee=Number(row.dataset.price)+(off.checked?Number(root.dataset.cost):0);
     const minutes=Number(row.dataset.minutes)+(off.checked?Number(root.dataset.time):0);
     jobs.push(row.querySelector('strong').textContent+(off.checked?' с демонтажем':'')+' · '+rub(fee)+' · '+minutes+' мин');
     prep.push(row.dataset.prep);
     price+=fee;duration+=minutes;
   }
   if(!jobs.length){result.textContent='Выберите хотя бы один прибор выше.';return}
   if(!start.validity.valid||!start.value){result.textContent='Укажите начало работ с 09:00 до 19:00.';return}
   const from=start.valueAsNumber/60000;
   if(from+duration>1200){
     result.textContent=duration>660?'Работы дольше одной смены. Разделите их на два визита.':'Заканчиваем до 20:00. Начните не позднее '+time(1200-duration)+'.';return
   }
   const lines=[...jobs,'Всего '+rub(price)+' · '+duration+' мин',time(from)+' – '+time(from+duration),'Подготовьте к согласованию',...prep];
   result.replaceChildren(...lines.map(line=>{const el=document.createElement('div');el.textContent=line;return el}));
   save.disabled=false;
   return lines.join('\n');
 }
 root.addEventListener('input',calc);
 save.onclick=()=>{
   const quote=calc();if(!quote)return;
   const a=document.createElement('a');
   const title=document.querySelector('header b').textContent+' · '+document.querySelector('.hero small').textContent;
   a.href=URL.createObjectURL(new Blob([title+'\n'+quote+'\n'+root.lastElementChild.textContent],{type:'text/plain;charset=utf-8'}));
   a.download='visit.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 calc();
})();
