(()=>{
 const el=id=>document.getElementById(id);
 const {glass,sash,fit}=el('estimate').dataset;
 const out=document.querySelector('output'), frame=el('frame');
 const money=n=>n.toLocaleString('ru-RU')+' ₽';
 let summary='';
 function update(){
   const w=el('w').valueAsNumber,h=el('h').valueAsNumber,n=Number(el('side').value);
   const valid=el('w').validity.valid&&el('h').validity.valid&&[0,1,2].includes(n);
   el('save').disabled=!valid;
   frame.hidden=!valid;
   summary='';
   el('caption').textContent='';
   if(!valid){out.textContent='Укажите целые миллиметры. Ширина 1000–2000, высота 900–2100.';return}
   frame.style.width= Math.min(100, 100*w/h)+'%';
   frame.style.aspectRatio=w+'/'+h;
   frame.dataset.open=n;
   const area=w*h/1e6;
   const lines=[['Рама и стеклопакет',Math.round(area*glass)],['Открывание',n*sash],['Монтаж',el('fit').checked?Math.round(area*fit):0]];
   lines.push(['Итого',lines.reduce((s,x)=>s+x[1],0)]);
   const title=w+' × '+h+' мм · '+area.toLocaleString('ru-RU',{maximumFractionDigits:6})+' м²';
   el('caption').textContent=title;
   out.replaceChildren();
   for(const [name,price] of lines){
     const row=document.createElement('div'),sum=document.createElement('b');
     sum.textContent=money(price);row.append(name,sum);out.append(row);
   }
   summary=[document.title,title,el('side').selectedOptions[0].text,...lines.map(x=>x[0]+' — '+money(x[1])),...Array.from(document.querySelectorAll('.panel p'),p=>p.textContent)].join('\n');
 }
 el('estimate').addEventListener('input',update);
 el('save').onclick=()=>{
   update();if(!summary)return;
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob(['\ufeff',summary],{type:'text/plain;charset=utf-8'}));
   a.download='okno.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 update();
})();
