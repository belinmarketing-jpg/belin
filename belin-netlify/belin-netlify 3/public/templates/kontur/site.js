(()=>{
 const q=s=>document.querySelector(s),form=q('form'),out=q('#result'),save=q('#save'),rates=form.dataset;
 form.onsubmit=e=>e.preventDefault();
 function calculate(){
   out.replaceChildren();save.disabled=true;save.onclick=null;
   const bad=form.querySelector(':invalid');
   if(bad){out.textContent='Проверьте поле «'+bad.parentElement.firstChild.textContent+'». Введите целое число от '+bad.min+' до '+bad.max+'.';return}
   const [area,deck,km]=[...form.elements].map(i=>i.valueAsNumber);
   const house=area*rates.rate,finish=area*rates.finish,terrace=deck*rates.deck,delivery=km*rates.travel,total=house+terrace+delivery;
   const lines=[document.title,'Дом '+area+' м² · терраса '+deck+' м² · доставка '+km+' км'];
   for(const [name,sum,last] of [['Дом без отделки',house],['Терраса',terrace],['Доставка',delivery],['Доплата за отделку',finish],['Итого без отделки',total,true],['Итого с отделкой',total+finish,true]]){
     const line=document.createElement(last?'strong':'div'),val=document.createElement('span');
     val.textContent=sum.toLocaleString('ru-RU')+' ₽';line.append(name,val);out.append(line);lines.push(name+' — '+val.textContent)
   }
   save.disabled=false;
   save.onclick=()=>{
    const a=document.createElement('a');a.download='smeta.txt';
    a.href=URL.createObjectURL(new Blob([[...lines,...Array.from(document.querySelectorAll('#options p,#calc>p'),p=>p.textContent)].join('\n')],{type:'text/plain;charset=utf-8'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
   }
 }
 form.oninput=calculate;calculate()
})();
