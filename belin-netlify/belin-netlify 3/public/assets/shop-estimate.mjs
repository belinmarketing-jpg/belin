// Rates come from the same public service records as /services. Only quote
// a recognized service with a supported price format and billing unit.
export const shopName='Интернет-магазин на WordPress';
export const shopPath='/services/ecommerce';
export const isShop=row=>row?.id===95&&row.title===shopName&&row.published!==false;
export const modes=[
  {id:'basic',service:24,name:'Базовая',help:'Название, цена, описание, фотографии и основные характеристики по вашим материалам.'},
  {id:'extended',service:25,name:'Расширенная',help:'Подробное описание и галерея с дополнительными изображениями.'},
  {id:'complex',service:26,name:'Сложная',help:'Группы характеристик и параметры для фильтрации, описание и фотографии.'},
  {id:'self',name:'Заполним сами',help:'Вы добавляете товары в готовый каталог. В расчёте только разработка магазина.'},
  {id:'import',name:'Импорт из файла',help:'Проверим на примере выгрузки, как связаны артикулы, варианты, остатки и фото. Импорт оценим отдельно.'}
];
export const rub=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽';
export function shopRates(rows){
  function read(row,starting=false){
    if(!row||row.published===false||row.price_note?.trim())return null;
    const match=String(row.price).trim().match(/^(от )?(\d{1,3}(?:[ \u00a0\u202f]\d{3})*|\d+) ₽$/u);
    if(!match||(!starting&&match[1]))return null;
    const value=Number(match[2].replace(/\s/g,''));
    return value>0&&Number.isSafeInteger(value)?{value,from:!!match[1]}:null;
  }
  const shop=read(rows.find(isShop),true);
  const fees={};
  for(const mode of modes.filter(x=>x.service)){
    const row=rows.find(x=>x.id===mode.service&&x.title==='Карточка товара — '+mode.name.toLowerCase());
    fees[mode.id]=read(row)?.value??null;
  }
  return {shop,fees};
}
export function estimate(rates,choice,count){
  const mode=modes.find(m=>m.id===choice);
  if(!mode||mode.service&&(!Number.isInteger(count)||count<0||count>10000)){
    return {invalid:true,notice:'Укажите целое число от 0 до 10 000.'};
  }
  const base=rates.shop;
  const price=base?(base.from?'от ':'')+rub(base.value):'По запросу';
  const unit=rates.fees[choice];
  const manual=!!mode.service;
  const caption=manual?mode.name+' карточка × '+count:mode.name;
  const extra=manual&&count?(unit?unit*count:null):choice==='import'?null:0;
  const subtotal=base&&extra!=null&&Number.isSafeInteger(base.value+extra)?base.value+extra:null;
  const total=subtotal?(base.from?'от ':'')+rub(subtotal):'По запросу';
  const amount=extra===null?'По запросу':manual&&count?rub(extra):'Без доплаты';
  return {price,caption,total,amount,summary:caption+'. '+(subtotal?'Ориентир — '+total+'.':'Нужна оценка проекта.')};
}
