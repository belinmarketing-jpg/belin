import {products} from './products.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.body.dataset.root;
const key='belin-rosa-cart-v1';
const rub=n=>n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽';
const checkout=$('#checkout'),order=$('#order'),field=$('#item-quantity');
const menu=$('#menu'),nav=$('#nav');
function toggle(open){
  menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
let timer;
function notify(msg,basket=false){
  const notice=$('#notice');
  notice.textContent=msg;
  if(basket){
    const link=document.createElement('a');link.textContent='В корзину →';link.href=root+'cart/';notice.append(link);
  }
  clearTimeout(timer);
  timer=setTimeout(()=>{if(!notice.contains(document.activeElement))notice.textContent=''},4000);
}
function readCart(){
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    return Object.fromEntries(Object.entries(saved).filter(([id,n])=>Object.hasOwn(products,id)&&Number.isInteger(n)&&n>0&&n<=99));
  }catch{return {}}
}
let cart=readCart();
function totals(){
  const courier=order.elements.delivery.value==='courier',shipping=courier?390:0;
  $('#address-wrap').hidden=!courier;
  order.elements.address.required=courier;
  order.elements.address.disabled=!courier;
  const goods=Object.entries(cart).reduce((s,[id,n])=>s+n*products[id].price,0);
  $('#goods').textContent='Товары · '+rub(goods);
  $('#shipping').textContent=courier?'Курьер · '+rub(shipping):'Самовывоз · бесплатно';
  $('#total').textContent='Итого '+rub(goods?goods+shipping:0);
  order.querySelector('output').textContent='';
}
function render(){
  const entries=Object.entries(cart);
  $('#count').textContent=entries.reduce((s,[,n])=>s+n,0);
  if(!checkout)return;
  checkout.hidden=!entries.length;$('#empty').hidden=!!entries.length;
  $('#cart-items').innerHTML=entries.map(([id,n])=>{
    const p=products[id];
    return `<article class="cart-row">
     <img src="${root}media/${p.image}.webp" alt="${p.name}"><div><a href="${root}product/${id}/">${p.name}</a><p>${rub(n*p.price)}</p></div>
     <div class="quantity"><button type="button" data-minus="${id}" aria-label="Уменьшить количество · ${p.name}">−</button><span>${n}</span><button type="button" data-add="${id}" aria-label="Увеличить количество · ${p.name}" ${n===99?'disabled':''}>+</button></div>
     <button type="button" data-remove="${id}" aria-label="Удалить · ${p.name}">×</button></article>`;
  }).join('');
  totals();
}
function sync(){cart=readCart();render()}
window.addEventListener('pageshow',sync);
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync()});
if(field){
  const qty=Number(new URLSearchParams(location.search).get('qty'));
  if(Number.isInteger(qty)&&qty>=1&&qty<=99)field.value=String(qty);
  const item=products[$('.product-purchase [data-add]').dataset.add];
  const subtotal=()=>{$('#subtotal').textContent=field.validity.valid?'Сумма · '+rub(field.valueAsNumber*item.price):'Введите целое число от 1 до 99'};
  field.addEventListener('input',subtotal);subtotal();
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-add],[data-minus],[data-remove]');
  if(!button)return;
  const {add,minus,remove,qty}=button.dataset,id=add||minus||remove;
  if(!Object.hasOwn(products,id)||field&&!field.reportValidity())return;
  const amount=field?field.valueAsNumber:Number(qty||1);
  if(!Number.isInteger(amount)||amount<1||amount>99)return;
  const current=readCart(),n=remove?0:(current[id]||0)+(add?amount:-1);
  if(n>99){notify('Не больше 99 шт. одного товара',true);return}
  if(n>0)current[id]=n;else delete current[id];
  try{
    localStorage.setItem(key,JSON.stringify(current));
  }catch{
    notify('Для корзины разрешите сайту хранить данные в браузере.');return;
  }
  cart=current;render();
  if(checkout){
    const selector=add&&n<99?'add':'minus';
    (checkout.querySelector(`[data-${selector}="${id}"]`)||checkout.querySelector('[data-minus]')||$('#empty a'))?.focus({preventScroll:true});
  }else notify(products[id].name+' · добавлено '+amount+' шт.',true);
});
if(order){
  const note=$('[name=note]'),phone=order.elements.phone;
  const draw=()=>{
    const str=note.value.trim();
    $('#message').textContent=str||'Для тебя';
    $('#counter').textContent=note.value.length+' из 160'+(str?'':' · без текста открытку не добавим');
    order.querySelector('output').textContent='';
  };
  all('[data-paper]').forEach(b=>b.addEventListener('click',()=>{
    all('[data-paper]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    $('#postcard').dataset.paper=b.dataset.paper;draw();
  }));
  note.addEventListener('input',draw);draw();
  order.elements.delivery.addEventListener('change',totals);
  order.addEventListener('input',()=>{order.querySelector('output').textContent='';phone.setCustomValidity('')});
  order.addEventListener('submit',e=>{
    e.preventDefault();
    if(!Object.keys(cart).length)return;
    const valid=/^\+?[\d ()-]+$/.test(phone.value.trim())&&/^\d{10,15}$/.test(phone.value.replace(/\D/g,''));
    phone.setCustomValidity(valid?'':'Укажите телефон с кодом города или оператора');
    if(!phone.reportValidity())return;
    order.querySelector('output').textContent='Демо-заказ проверен. '+$('#total').textContent+
      (note.value.trim()?'. С открыткой.':'. Без открытки.')+' Оплата и отправка отключены.';
  });
}
const contact=$('#contact-form');
contact?.addEventListener('submit',e=>{
  e.preventDefault();
  contact.querySelector('output').textContent=contact.elements.message.value.trim()?'Демо-заявка заполнена. Отправка отключена.':'Напишите вопрос для флориста.';
});
const sort=$('#product-sort'),grid=$('#catalog-products');
if(sort&&grid){
  const initial=[...grid.children];
  const value=card=>products[card.querySelector('[data-add]').dataset.add].price;
  function arrange(){
    const cards=[...initial];
    if(sort.value!=='default')cards.sort((a,b)=>(sort.value==='asc'?1:-1)*(value(a)-value(b)));
    grid.append(...cards);
  }
  sort.addEventListener('change',arrange);
  window.addEventListener('pageshow',arrange);
}
const budget=$('#budget');
if(budget){
  const palettes={
    soft:['morning','silk','soft'],
    joy:['warm-tulips','july','garden'],
    bold:['after-rain','garden','soft']
  };
  let tone='soft',index=0;
  function match(){
    const limit=Number(budget.value);
    $('#limit').textContent=rub(limit);
    const candidates=palettes[tone].map(id=>products[id]).filter(p=>p.price<=limit);
    const p=candidates.length?candidates[index%candidates.length]:products.tulip;
    let n=1;
    if(!candidates.length){
      n=Math.floor(limit/p.price);
      if(n%2===0)n--;
    }
    const url=root+'product/'+p.id+'/'+(n>1?'?qty='+n:'');
    $('#match-title').textContent=p.name+(n>1?' · '+n+' шт.':'');
    $('#match-title').href=url;$('#match-open').href=url;
    const image=$('#match-open img');
    image.src=root+'media/'+p.image+'.webp';image.alt=p.name;
    $('#match-price').textContent=rub(p.price*n);
    $('#match-add').dataset.add=p.id;$('#match-add').dataset.qty=n;
    $('#another').hidden=candidates.length<2;
  }
  budget.addEventListener('input',()=>{index=0;match()});
  all('[data-tone]').forEach(b=>b.addEventListener('click',()=>{
    all('[data-tone]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    tone=b.dataset.tone;index=0;match();
  }));
  $('#another').addEventListener('click',()=>{index++;match()});
  match();
}
render();
