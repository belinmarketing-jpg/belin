(()=>{
 const el=id=>document.getElementById(id);
 const {rate,kit,extra,included}=el('rent').dataset;
 const money=x=>x.toLocaleString('ru-RU')+' ₽';
 function calc(){
   const [start,h,p]=['start','hours','people'].map(id=>Number(el(id).value));
   let error='';
   if(!Number.isInteger(h)||h<1||h>13)error='Укажите от 1 до 13 полных часов.';
   else if(!Number.isInteger(start)||start<9||start+h>22)error='Зал закрывается в 22:00. Начните раньше или сократите съёмку.';
   else if(!Number.isInteger(p)||p<1||p>10)error='Укажите от 1 до 10 человек, включая фотографа.';
   el('save').disabled=!!error;
   if(error){el('result').textContent=error;return}
   const team=Math.max(0,p-included)*extra*h,light=el('kit').checked?Number(kit):0;
   const lines=[start+':00 — '+(start+h)+':00 · '+p+' чел.','Зал · '+h+' ч × '+money(+rate)+' = '+money(rate*h),'Доплата за группу · '+money(team),'Свет · '+(el('kit').checked?money(light):'свой'),'Итого '+money(rate*h+team+light)];
   el('result').replaceChildren(...lines.map(line=>{const row=document.createElement('div');row.textContent=line;return row}));
   return lines.join('\n');
 }
 el('rent').addEventListener('input',calc);
 el('save').onclick=()=>{
   const quote=calc();if(!quote)return;
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([document.querySelector('header b').textContent+' · '+document.querySelector('figcaption').textContent+'\n'+quote+'\nРасчёт без бронирования.'],{type:'text/plain;charset=utf-8'}));
   a.download='studio.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 };
 calc();
})();
