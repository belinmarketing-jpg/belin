import {shopRates,modes,rub,estimate} from './shop-estimate.mjs';
import {serviceDisplay} from './service-display.mjs';

const get=id=>document.getElementById(id);
const switches=document.querySelector('.case-choices');
switches.hidden=false;
for(const control of switches.querySelectorAll('button')){
  control.addEventListener('click',()=>{
    for(const other of switches.querySelectorAll('button')){
      other.setAttribute('aria-pressed',String(other===control));
      get(other.getAttribute('aria-controls')).hidden=other!==control;
    }
  });
}
const choice=get('fill-mode'),count=get('card-count'),form=get('lead-form');
const include=get('attach-estimate'),message=form.elements.message;
const maxLength=message.maxLength;
const panel=document.querySelector('.shop-calc');
let rates=JSON.parse(panel.dataset.rates),summary='';

function syncAttachment(){
  const extra=include.checked&&summary?summary.length+2:0;
  message.maxLength=maxLength-extra;
  message.setCustomValidity(message.value.length>message.maxLength?'Сократите сообщение или уберите расчёт.':'');
}
function refresh(){
  const mode=modes[choice.selectedIndex];
  get('fill-help').textContent=mode.help;
  get('card-row').hidden=!mode.service;
  const quote=estimate(rates,choice.value,count.valueAsNumber);
  get('count-alert').textContent=quote.notice||'';
  count.setAttribute('aria-invalid',String(!!quote.invalid));
  get('shop-total').textContent=quote.total||'—';
  get('item-label').textContent=quote.caption||'Карточки';
  get('item-cost').textContent=quote.amount||'—';
  get('shop-limit').textContent=quote.invalid?'Проверьте количество карточек.':choice.value==='import'?'Для расчёта импорта понадобится образец выгрузки.':'Точную смету согласуем после разбора каталога.';
  get('discuss-estimate').hidden=!!quote.invalid;
  get('shop-attachment').hidden=!!quote.invalid;
  if(quote.invalid)include.checked=false;
  summary=quote.summary||'';
  get('estimate-copy').textContent=summary;
  syncAttachment();
  for(const button of panel.querySelectorAll('[data-step]')){
    button.disabled=button.dataset.step==='-1'?count.valueAsNumber<=0:count.valueAsNumber>=10000;
  }
}
function setRates(next){
  rates=next;
  for(const node of document.querySelectorAll('[data-base]')){
    node.textContent=next.shop?(next.shop.from?'от ':'')+rub(next.shop.value):'По запросу';
  }
  for(const [i,mode] of modes.entries()){
    const unit=next.fees[mode.id];
    choice.options[i].textContent=mode.name+(unit?' · '+rub(unit)+'/шт.':mode.service?' · по запросу':'');
  }
  refresh();
}
for(const button of panel.querySelectorAll('[data-step]')){
  button.addEventListener('click',()=>{
    if(!count.validity.valid)count.value='0';
    if(button.dataset.step==='1')count.stepUp();else count.stepDown();
    refresh();
  });
}
choice.addEventListener('change',refresh);
count.addEventListener('input',refresh);
include.addEventListener('change',syncAttachment);
message.addEventListener('input',syncAttachment);
get('discuss-estimate').addEventListener('click',()=>{
  include.checked=true;
  syncAttachment();
  document.dispatchEvent(new CustomEvent('belin:goal',{detail:{action:'shop_estimate_enquiry'}}));
});
form.addEventListener('formdata',e=>{
  if(include.checked&&summary){
    const text=String(e.formData.get('message')||'').trim();
    e.formData.set('message',[text,summary].filter(Boolean).join('\n\n'));
  }
});
form.addEventListener('reset',()=>queueMicrotask(syncAttachment));
get('calc-heading').textContent='Расчёт стоимости';
get('discuss-estimate').firstChild.textContent='Приложить к заявке ';
get('shop-choices').hidden=false;
setRates(rates);
window.BELIN_PUBLIC_DATA?.then(data=>{
  if(Array.isArray(data.services))setRates(shopRates(data.services.map(serviceDisplay)));
}).catch(()=>{
  get('calc-heading').textContent='Расчёт по сохранённому прайсу';
});
