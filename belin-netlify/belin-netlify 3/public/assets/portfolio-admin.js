window.belinPortfolioAdmin=function({box,rows,version,api,reload,flash,esc}){
 const endpoint='/api/admin/cases';
 const types={text:'Текст',steps:'Этапы работы',image:'Изображение',gallery:'Галерея',video:'Видео',metric:'Показатель',result:'Результат',link:'Ссылка'};
 const themes={inzheks:'Инженерное оборудование',paths:'Схема продукта',plain:'Нейтральная',kadro:'Синий объём',kris:'Пузырьки',scan:'Облако точек',tss:'Бирюзовый металл',zarya:'Винил',passport:'Индиго',show:'Знак',white:'Светлая',rose:'Лепестки',sloy:'Дерево',cars:'Серебро',complex:'Графит',restart:'Техника',clean:'Лайм',studio:'Сталь',templates:'Хром',wear:'На весь кадр',people:'Логотип'};
 const options=(dict,value)=>Object.entries(dict).map(([v,label])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(label)}</option>`).join('');
 const button=(act,label,attr='',style='secondary')=>`<button type="button" class="btn ${style}" data-action="${act}" ${attr}>${esc(label)}</button>`;
 const lockedCase=id=>['outline-106','seed-belin-studio','seed-belin-templates','seed-belin-merch'].includes(id);
 const search=(s)=>String(s||'').toLocaleLowerCase('ru');
 const call=(body,method='POST',path='')=>api(endpoint+path,{method,body:JSON.stringify(body)});
 let edit,dialog,dirty=false,uploads=0,locked=false;
 function list(){
   const count=rows.filter(c=>c.published).length;
   box.innerHTML=`<section class="panel pa"><div class="item-actions">${button('new','Создать кейс','','primary')}<a class="btn secondary" href="/cases" target="_blank" rel="noopener">Портфолио</a></div>
   <div class="fields"><label class="field">Поиск<input type="search" data-search placeholder="Проект или бренд"></label>
   <label class="field">Статус<select data-status><option value="">Все (${rows.length})</option><option value="yes">Опубликованы (${count})</option><option value="no">Черновики (${rows.length-count})</option></select></label></div>
   <p class="notice">Сначала идут закреплённые кейсы. Внутри каждой группы меньший номер показывается выше.</p>
   <div class="items">${rows.map((c,i)=>`<article data-row="${i}" class="item">
   <div class="item-head"><h3>${esc(c.client||c.title)} ${c.featured?'<span class="badge">Закреплён</span>':''}</h3>
   <small>${c.published?'Опубликован':'Черновик'} · № ${c.sort}</small></div>
   <p>${esc(c.client&&c.client!==c.title?c.title:c.summary)}</p>
   <div class="item-actions">${button('edit','Редактировать','','primary')}${lockedCase(c.id)?'<span class="notice">Публикация закрыта</span>':button('toggle',c.published?'Снять с публикации':'Опубликовать')}${c.published?`<a href="/cases/${esc(c.slug)}" target="_blank" rel="noopener" class="btn secondary">Открыть</a>`:''}${button('remove','Удалить','','danger')}</div>
   </article>`).join('')}</div></section>`;
   function filter(){
     const q=search(box.querySelector('[data-search]').value),status=box.querySelector('[data-status]').value;
     box.querySelectorAll('[data-row]').forEach(el=>{
       const c=rows[el.dataset.row];el.hidden=!(search([c.client,c.title,c.summary,c.notes,c.slug].join(' ')).includes(q)&&(!status||status===(c.published?'yes':'no')));
     });
   }
   box.querySelector('[data-search]').oninput=filter;
   box.querySelector('[data-status]').onchange=filter;
   box.querySelector('.pa').onclick=async ev=>{
     const action=ev.target.closest('button')?.dataset.action;
     if(!action||locked)return;
     const c=rows[ev.target.closest('[data-row]')?.dataset.row];
     if(action==='new'||action==='edit')return openEditor(c);
     if(action==='remove'&&!confirm('Удалить кейс «'+(c.client||c.title)+'»? Публичная страница перестанет открываться.'))return;
     if(action==='toggle'&&!c.published&&!confirm('Опубликовать кейс на belin.su?'))return;
     await mutate({id:c.id,version,confirm:action==='remove',item:{...c,published:!c.published}},action==='remove'?'DELETE':'POST');
   };
 }
 async function mutate(body,method){
   if(locked||uploads)return;
   locked=true;
   try{
     await call(body,method);dirty=false;dialog?.close();
     await reload();flash('Портфолио обновлено.');
   }catch(e){error(e.message)}
   finally{locked=false}
 }
 function error(message){
   if(dialog?.open)dialog.querySelector('[role=alert]').textContent=message;
   else flash(message);
 }
 function field(key,label,value='',type='text',full=false){
    const attrs=`data-key="${esc(key)}"`;
    const field=type==='area'?`<textarea rows="4" ${attrs}>${esc(value)}</textarea>`:`<input type="${type}" ${attrs} value="${esc(value)}">`;
    return `<label class="field ${full?'wide':''}">${esc(label)}${field}</label>`;
 }
 function upload(key,label,src='',video=false){
   return `<div class="pa-upload">${field(key,label,src)}<label class="pa-file">Загрузить ${video?'видео':'изображение'}<input type="file" data-upload="${key}" accept="${video?'video/webm,video/mp4':'image/png,image/jpeg,image/webp,image/avif'}"></label></div>`;
 }
 function mediaRow(x,i){
   return `<div class="pa-media fields" data-media="${i}">${upload('src','Изображение '+(i+1),x.src)}${field('alt','Что изображено',x.alt)}
     <div class="item-actions wide">${button('media-up','Выше',i?'':'disabled')}${button('media-down','Ниже')}${button('media-remove','Убрать кадр')}</div></div>`;
 }
 function blockView(b,i){
   const parts=[field('title',b.type==='link'?'Текст ссылки':b.type==='metric'?'Подпись':'Заголовок',b.title,'text',true)];
   if(['text','result','steps'].includes(b.type))parts.push(field('body',b.type==='steps'?'По одному этапу на строку':'Текст',b.body,'area',true));
   if(b.type==='metric')parts.push(field('value','Значение',b.value));
   if(b.type==='link')parts.push(field('src','Адрес ссылки',b.src));
   if(['image','video'].includes(b.type)){
     parts.push(upload('src','Адрес файла',b.src,b.type==='video'),field('alt','Описание',b.alt));
     if(b.type==='video')parts.push(upload('poster','Обложка видео',b.poster));
   }
   if(b.type==='gallery')parts.push(`<div class="wide">${b.items.map(mediaRow).join('')}${button('media-add','Добавить изображение')}</div>`);
   return `<section class="item pa-block" data-block="${i}"><div class="item-head"><b>${i+1} / ${types[b.type]}</b><div class="item-actions">${button('up','Выше',i?'':'disabled')}${button('down','Ниже',i===edit.blocks.length-1?'disabled':'')}${button('drop','Убрать','','danger')}</div></div><div class="fields">${parts.join('')}</div></section>`;
 }
 function openEditor(c){
   edit=structuredClone(c||{title:'',client:'',slug:'',categories:[],kind:'',tags:[],theme:'plain',sort:100,blocks:[],published:false});
   dirty=false;
   dialog=document.createElement('dialog');dialog.className='pa pa-editor';box.append(dialog);
   const basic=(key,label,type='text',full=false)=>field(key,label,edit[key],type,full);
   const cats=[...new Set(rows.flatMap(r=>r.categories))];
   dialog.innerHTML=`<div class="pa-top"><strong>${c?'Редактирование':'Новый кейс'}</strong>${button('close','Закрыть')}</div>
    <div class="pa-pad"><div class="fields">
    ${basic('client','Бренд или клиент')}${basic('title','Название проекта')}
    ${basic('slug','Адрес после /cases/')}<label class="field">Формат<select data-key="kind">${options({'':'Выберите формат','Запуск':'Запуск','Концепт':'Концепт','Демо':'Демо','Продукт студии':'Продукт студии','Продукт':'Продукт','Архив':'Архив'},edit.kind)}</select></label>
    ${field('categories','Категории через запятую',edit.categories.join(', '))}${field('tags','Направления работы через запятую',edit.tags.join(', '))}
    <div class="wide item-actions">${cats.map((v,i)=>button('category',v,`data-n="${i}"`)).join('')}</div>
    ${basic('summary','Задача для карточки','area',true)}${basic('result','Подтверждённый результат','area',true)}
    ${basic('url','Ссылка на проект')}${basic('sort','Порядок','number')}
    <label class="field">Оформление<select data-key="theme">${options(themes,edit.theme)}</select></label>
    <label class="pa-check"><input type="checkbox" data-key="featured" ${edit.featured?'checked':''}> Закрепить в начале списка</label>
    ${upload('cover','Обложка или экран компьютера',edit.cover)}${upload('mobile','Экран телефона для пары устройств',edit.mobile)}
    ${basic('alt','Описание обложки','text',true)}</div>
    <p class="notice">Два экрана автоматически помещаются в устройства. Для готовой обложки оставьте второе поле пустым. Загруженные файлы публичны даже для черновика. JPG, PNG, WebP, AVIF, MP4 и WebM до 4 МБ. Для больших файлов укажите ссылку HTTPS.</p>
    <h2>Содержание</h2><div class="items" data-blocks>${edit.blocks.map(blockView).join('')}</div>
    <div class="item-actions pa-insert"><label>Блок <select data-add>${options(types,'text')}</select></label>${button('add','Добавить блок')}</div>
    <h2>Поиск и соцсети</h2><div class="fields">${basic('seoTitle','Title')}${upload('ogImage','Картинка для соцсетей',edit.ogImage)}
    ${basic('seoDescription','Description','area',true)}${basic('notes','Заметки редактора. Видны только в админке','area',true)}</div></div>
    <div class="pa-bottom"><div role="alert"></div><div class="item-actions">${button('preview','Предпросмотр')}${button('draft',edit.published?'Снять и сохранить черновик':'Сохранить черновик')}${lockedCase(edit.id)?'':button('publish',edit.published?'Сохранить на сайте':'Опубликовать','','primary')}</div></div>`;
   if(lockedCase(edit.id)){
     for(const field of dialog.querySelectorAll('input[type=file]'))field.disabled=true;
     dialog.querySelector('.pa-pad').insertAdjacentHTML('afterbegin','<p class="notice">Для этого материала публикация и загрузка файлов отключены. Для предпросмотра используется обезличенная иллюстрация.</p>');
   }
   if(lockedCase(edit.id)){
     const local=document.createElement('label');
     local.className='field';
     local.innerHTML='<span>Открыть текстовый черновик с этого устройства</span><input type="file" accept=".json,application/json"><small>Файл читается на устройстве. Проверьте текст перед сохранением. Материал останется закрытым.</small>';
     const input=local.querySelector('input');
     input.onchange=async e=>{
       e.stopPropagation();
       const file=input.files[0];if(!file)return;
       const original=edit;
       try{
         if(file.size>126000)throw Error();
         const j=JSON.parse(await file.text());
         if(!dialog.open || edit!==original)return;
         if(j.id!==edit.id || j.published!==false || !Array.isArray(j.blocks) || j.blocks.length>60)throw Error();
         const next={...edit,published:false,theme:'paths',mobile:'',cover:'',url:'',ogImage:''};
         for(const key of ['title','client','summary','result','kind','alt','notes']){
           if(typeof j[key]!=='string')throw Error();
           next[key]=j[key];
         }
         for(const key of ['tags','categories']){
           if(!Array.isArray(j[key])||!j[key].every(v=>typeof v==='string'))throw Error();
           next[key]=j[key];
         }
         next.blocks=j.blocks.map(({type,title,body})=>{
           if(!['text','result','steps'].includes(type)||typeof title!=='string'||typeof body!=='string')throw Error();
           return {type,title,body};
         });
         const previous=dialog;
         previous.onclose=null;previous.close();previous.remove();
         openEditor(next);dirty=true;
       }catch{input.value='';error('Выберите текстовый черновик этого проекта в формате JSON.')}
     };
     dialog.querySelector('.pa-pad').prepend(local);
   }
   function collect(parent){
     const result={};
     for(const el of parent.querySelectorAll('[data-key]')){
       if(el.closest('[data-media],[data-block],dialog')!==parent)continue;
       result[el.dataset.key]=el.type==='checkbox'?el.checked:el.value;
     }
     return result;
   }
   const split=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
   function sync(){
     Object.assign(edit,collect(dialog));
     for(const k of ['categories','tags'])edit[k]=split(edit[k]);
     edit.blocks=Array.from(dialog.querySelectorAll('[data-block]'),(el,i)=>{
       const b={type:edit.blocks[i].type,...collect(el)};
       if(b.type==='gallery')b.items=Array.from(el.querySelectorAll('[data-media]'),collect);
       return b;
     });
   }
   function redraw(i){
     dialog.querySelector('[data-blocks]').innerHTML=edit.blocks.map(blockView).join('');
     const target=dialog.querySelector('[data-block="'+i+'"]');
     target?.scrollIntoView({block:'nearest'});
   }
   function move(a,i,d){
     if(i+d>=0&&i+d<a.length)[a[i],a[i+d]]=[a[i+d],a[i]];
   }
   function close(){
     if(uploads||locked)return;
     if(!dirty||confirm('Закрыть без сохранения изменений?'))dialog.close();
   }
   dialog.oncancel=e=>{e.preventDefault();close()};
   dialog.onclose=()=>dialog.remove();
   dialog.oninput=e=>{if(e.target.type!=='file')dirty=true};
   dialog.onchange=async e=>{
     const el=e.target,file=el.files?.[0];if(!file)return;
     if(lockedCase(edit.id)){el.value='';return error('Для этого материала загрузка файлов отключена.')}
     if(file.size>4*1024*1024){el.value='';return error('Максимальный размер файла — 4 МБ.')}
     uploads++;el.disabled=true;error('Загружаем файл…');
     try{
       const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>no(Error('Не удалось прочитать файл.'));reader.readAsDataURL(file)});
       const res=await call({data,type:file.type},'POST','/upload');
       el.closest('.pa-upload').querySelector('[data-key]').value=res.url;dirty=true;error('');
     }catch(e){error(e.message)}finally{uploads--;el.disabled=false;el.value=''}
   };
   dialog.onclick=async ev=>{
     const btn=ev.target.closest('[data-action]');if(!btn||locked||uploads)return;
     const a=btn.dataset.action;
     if(a==='close')return close();
     error('');sync();
     if(a==='preview'){
       try{
         const r=await call({item:edit},'POST','/preview');
         const d=document.createElement('dialog');d.className='pa-preview';
         d.innerHTML='<form method="dialog"><button class="btn">Вернуться к редактированию</button></form><iframe title="Предпросмотр кейса" sandbox=""></iframe>';
         d.querySelector('iframe').srcdoc=r.html;dialog.append(d);d.showModal();d.onclose=()=>d.remove();
       }catch(e){error(e.message)}
       return;
     }
     if(a==='publish'||a==='draft'){
       if(a==='draft'&&edit.published&&!confirm('Снять кейс с публикации и сохранить черновик?'))return;
       return mutate({version,id:edit.id,item:{...edit,published:a==='publish'}},'POST');
     }
     dirty=true;
     if(a==='category'){
       const v=cats[btn.dataset.n],el=dialog.querySelector('[data-key="categories"]');
       el.value=(edit.categories.includes(v)?edit.categories.filter(x=>x!==v):[...edit.categories,v]).join(', ');return;
     }
     const i=Number(btn.closest('[data-block]')?.dataset.block),j=Number(btn.closest('[data-media]')?.dataset.media);
     if(a==='add'){
       edit.blocks.push({type:dialog.querySelector('[data-add]').value,items:[]});
       return redraw(edit.blocks.length-1);
     }
     if(a==='drop'){if(!confirm('Убрать блок?'))return;edit.blocks.splice(i,1)}
     if(a==='up'||a==='down'){const d=a==='up'?-1:1;move(edit.blocks,i,d);return redraw(i+d)}
     if(a.startsWith('media-')){
       const items=edit.blocks[i].items;
       if(a==='media-add')items.push({src:'',alt:''});
       if(a==='media-remove')items.splice(j,1);
       if(a==='media-up'||a==='media-down')move(items,j,a==='media-up'?-1:1);
     }
     redraw(i);
   };
   dialog.showModal();
 }
 list();
};
