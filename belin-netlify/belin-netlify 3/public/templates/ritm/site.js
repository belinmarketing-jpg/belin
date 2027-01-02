(()=>{
 const q=s=>document.querySelector(s),days=[...document.querySelectorAll('[data-day]')],save=q('#save'),result=q('#result');
 const rates=[...document.querySelectorAll('[data-n]')].map(e=>[+e.dataset.n,+e.dataset.rate]);
 const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
 const best=[{sum:0,packs:[]}];
 for(let i=1;i<=20;i++){
   best[i]=rates.map(([n,price])=>{
     const prior=best[Math.max(0,i-n)];
     return {sum:price+prior.sum,packs:[n,...prior.packs]};
   }).sort((a,b)=>a.sum-b.sum||a.packs.length-b.packs.length)[0]
 }
 function render(){
   const selected=days.filter(b=>b.getAttribute('aria-pressed')==='true');
   save.disabled=!selected.length;save.onclick=null;
   if(save.disabled){result.textContent='Выберите хотя бы одно занятие в расписании.';return}
   const total=selected.length*4,{sum,packs}=best[total],single=total*rates[0][1];
   const plan=rates.filter(([n])=>packs.includes(n)).map(([n])=>(n===1?'Разовое':'Пакет на '+n)+' × '+packs.filter(x=>x===n).length).join(' + ');
   const lines=[total+' зан. за 4 недели',plan,'Итого — '+rub(sum),'Разовыми — '+rub(single),'Экономия — '+rub(single-sum)];
   result.textContent=lines.join('\n');
   save.onclick=()=>{
     const a=document.createElement('a');a.download='plan.txt';
     a.href=URL.createObjectURL(new Blob([[document.title,'Каждую неделю в течение 4 недель',...selected.map(b=>b.getAttribute('aria-label')),...lines,'Без бронирования. Уточните наличие мест в студии.'].join('\n')],{type:'text/plain;charset=utf-8'}));
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
   }
 }
 days.forEach(b=>b.onclick=()=>{
   const state=b.getAttribute('aria-pressed')!=='true';
   days.filter(x=>x.dataset.day===b.dataset.day).forEach(x=>x.setAttribute('aria-pressed',String(x===b&&state)));
   render()
 });
 q('#reset').onclick=()=>{days.forEach(b=>b.setAttribute('aria-pressed','false'));render()};render()
})();
