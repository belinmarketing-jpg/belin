(()=>{
 const q=s=>document.querySelector(s), items=[...document.querySelectorAll('article')],cart=new Map(), money=n=>n.toLocaleString('ru')+' ₽';
 const zone=q('#zone'),{min,free}=q('#bag').dataset,save=q('#save');
 const pair=()=>[+q('#left').value-1,+q('#right').value-1];
 const price=ids=>ids.reduce((sum,i)=>sum+Number(items[i].dataset.price),0)/2;
 const label=ids=>[...new Set(ids)].map(i=>items[i].querySelector('h3').textContent).join(' / ');
 function mix(){
  const ids=pair();
  document.querySelectorAll('.pie img').forEach((img,i)=>{img.src=items[ids[i]].querySelector('img').src});
  q('#cost').textContent=money(price(ids));q('#status').textContent='';
 }
 function change(ids,delta){
  const key=ids.slice().sort().join(''),count=(cart.get(key)||0)+delta;
  if(count>99){q('#status').textContent='Максимум 99 пицц одного вида';return}
  if(count>0)cart.set(key,count);else cart.delete(key);
  q('#status').textContent=delta>0?'В корзине · '+label(ids):'';
  draw();
 }
 function draw(){
  const rows=q('#rows'),lines=[];rows.replaceChildren();let total=0,num=0;
  for(const [key,n] of cart){
   const ids=key.split('').map(Number),cost=price(ids)*n,line=label(ids)+' × '+n+' · '+money(cost);
   total+=cost;num+=n;lines.push(line);
   const div=document.createElement('div'),span=document.createElement('span');span.textContent=line;div.append(span);
   for(const v of [-1,1]){
    const b=document.createElement('button');b.textContent=v<0?'−':'+';
    b.setAttribute('aria-label',(v<0?'Уменьшить ':'Увеличить ')+label(ids));b.disabled=v>0&&n>=99;
    b.onclick=()=>{change(ids,v);rows.querySelectorAll('button')[Math.max(0,lines.indexOf(line)*2+(v>0?1:0))]?.focus({preventScroll:true})};div.append(b)
   }
   rows.append(div)
  }
  q('#count').textContent=num;
  const pickup=zone.value==='0',fee=pickup||total>=+free?0:Number(zone.selectedOptions[0]?.dataset.fee);
  const error=!num?'Добавьте пиццу из меню.':!['0','1','2'].includes(zone.value)?'Сюда пока не доставляем. Выберите самовывоз.':!pickup&&total<+min?'До минимальной суммы не хватает '+money(+min-total)+'.':'';
  const result='Пицца · '+money(total)+'\n'+(error||(pickup?'Самовывоз':'Доставка · '+money(fee))+'\nИтого · '+money(total+fee));
  q('#result').textContent=result;save.disabled=!!error;
  save.onclick=()=>{if(error)return;const a=document.createElement('a');a.download='pizza.txt';a.href=URL.createObjectURL(new Blob([[document.title,...lines,zone.selectedOptions[0].text,result].join('\n')],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 }
 q('#left').onchange=q('#right').onchange=mix;q('#add').onclick=()=>change(pair(),1);
 items.forEach((item,i)=>item.querySelector('button').onclick=()=>change([i,i],1));
 zone.onchange=draw;mix();draw()
})();
