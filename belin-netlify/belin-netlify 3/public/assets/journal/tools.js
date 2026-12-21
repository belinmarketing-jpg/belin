if(document.querySelector(".receipt")){
const by=id=>document.getElementById(id);
const requestedPlan=new URLSearchParams(location.search).get('plan');
let plan=requestedPlan==='template'?0:requestedPlan==='shop'?2:1;
function fmt(n){return n.toLocaleString('ru-RU',{useGrouping:'always'})+' ₽'}
function calc(){
const units=by('units').valueAsNumber,option=Number(by('term').value),adapt=by('custom').checked;
const valid=plan!==2||(Number.isInteger(units)&&units>=0&&units<=10000);
for(const b of document.querySelectorAll('[data-plan]'))b.setAttribute('aria-pressed',String(+b.dataset.plan===plan));
for(const el of document.querySelectorAll('[data-opt]'))el.hidden=+el.dataset.opt!==plan;
const template=by('template-model').selectedOptions[0];
const terms=template.dataset;
const quoted=plan===0&&terms.start!==undefined;
by('template-extras').hidden=!quoted||!Number(terms.adaptation);
by('template-catalog-link').href=terms.url||'/templates';
by('template-catalog-link').textContent=template.value?'Посмотреть шаблон в каталоге ↗':'Открыть каталог шаблонов ↗';
by('extra').hidden=true;
const slip=document.querySelector('.slip');
slip.hidden=plan===0&&!template.value;
if(slip.hidden){
  by('limit').textContent='Выберите шаблон. В расчёт войдут запуск и 12 месяцев сопровождения. Адаптацию можно добавить отдельно.';
  return;
}
if(plan===0&&!quoted){
  by('basis').textContent='Шаблон '+template.value;
  by('start').textContent=terms.cost;
  by('period').textContent='Поддержка и настройка';
  by('ongoing').textContent='Уточним';
  by('known').textContent='Бюджет на первый год';
  by('sum').textContent='По запросу';
  by('limit').textContent='Для этого шаблона нет готовой годовой сметы. Откройте карточку и расскажите, что нужно настроить.';
  document.querySelector('.meter').hidden=true;
  return;
}
document.querySelector('.meter').hidden=false;
if(quoted){
  by('template-adaptation').textContent='Адаптация под бренд за '+fmt(Number(terms.adaptation));
  by('template-extra-price').textContent=fmt(Number(terms.adaptation));
}
const [title,start,detail,fee,info]=[
['Шаблон '+template.value,Number(terms.start),'Сопровождение · '+fmt(Number(terms.monthly))+' × 12',Number(terms.monthly)*12,terms.info],
['Лендинг на Tilda',49000,option===0?'Уже оплачено':option===9000?'Personal · 750 ₽ × 12':'Personal · 500 ₽ × 12',option,option===0?'Считаем только новые расходы. Если подписка закончится в течение года, добавьте продление. Домен отдельно.':'Домен и платные сервисы считаются отдельно. Предполагаем, что подписка оплачивается сверх сметы.'],
['Магазин на WordPress',93500,valid?'Карточки · 315 ₽ × '+units:'Карточки',valid?315*units:0,'Дополнительно уточните хостинг, домен, лицензии и обмен с учётной системой. Для большого каталога сравните цену импорта.']
][plan];
const addition=quoted&&adapt?Number(terms.adaptation):0,from=plan===2?'от ':'';
by('basis').textContent=title;by('start').textContent=from+fmt(start);by('period').textContent=detail;by('ongoing').textContent=valid?fmt(fee):'—';by('extra').hidden=!addition;
by('known').textContent=plan===2?'Минимум по выбранным работам':plan===1&&!option?'Осталось оплатить за год':'Известные расходы за год';
by('sum').textContent=valid?from+fmt(start+fee+addition):'—';
by('limit').textContent=valid?info:'Введите целое число от 0 до 10 000. Учитывайте только карточки с отдельной оплатой.';
by('units').setAttribute('aria-invalid',String(!valid));
document.querySelectorAll('.meter i').forEach((el,i)=>{let n=[start,fee,addition][i];el.hidden=!n||!valid;el.style.flex=String(n)})
}
for(const button of document.querySelectorAll('[data-plan]'))button.onclick=()=>{plan=+button.dataset.plan;calc()};
by('template-model').addEventListener('change',()=>{by('custom').checked=false;calc()});
for(const id of ['units','custom','term']){by(id).oninput=calc;by(id).onchange=calc}calc();
}
if(document.querySelector(".choose")){
const choices=[...document.querySelectorAll('[data-case]')],frame=document.querySelector('.layer');
for(const [index,b] of choices.entries())b.addEventListener('click',()=>{
frame.dataset.show=index;frame.setAttribute('aria-label',['Архивный экран «ТехСнабСтроя» на Tilda','Карточка радиатора из магазина «Инжекс»','Кабинет бригадира с учебной сменой MindShift'][index]);
document.getElementById('position').textContent='0'+(index+1)+' / 03';
choices.forEach((c,i)=>c.setAttribute('aria-pressed',String(i===index)));
document.querySelectorAll('.answer').forEach((a,i)=>a.hidden=i!==index)
});
}
if(document.querySelector(".route")){
const btns=[...document.querySelectorAll('[data-stage]')];
for(const [index,b] of btns.entries())b.addEventListener('click',()=>{
btns.forEach((c,i)=>c.setAttribute('aria-pressed',String(i===index)));
document.querySelectorAll('.cue').forEach((a,i)=>a.hidden=i!==index)
});
}
