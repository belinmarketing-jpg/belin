window.belinJournalAdmin=async({box,api,esc,flash,uploadImage})=>{
 const url='/api/admin/journal';
 const root=document.createElement('section');
 root.className='panel editor-list';
 box.replaceChildren(root);
 let edition;
 const send=(path,payload)=>api(url+path,{method:'POST',body:JSON.stringify(payload)});
 async function refresh(){
   root.textContent='Загружаем статьи…';
   try{
     edition=await api(url);
     if(!root.isConnected)return;
     const list=edition.entries;
     root.innerHTML=`<div class="item-head"><h2>Материалы · ${list.length}</h2><div class="item-actions"><a class="btn secondary" href="/blog" target="_blank" rel="noopener">Открыть журнал ↗</a><button type="button" class="btn" data-new>Новая статья</button></div></div>
     <p class="notice">Черновик можно сохранить отдельно. Текст на сайте изменится только после публикации.</p>
     <div class="items">${list.map((r,i)=>{
       const a=r.draft||r.live;
       return `<article class="item"><div class="item-head"><div><span class="badge">${r.live?r.draft?'На сайте · есть правки':'На сайте':'Черновик'}</span><h3>${esc(a.title)}</h3><span>${esc(a.category)} · ${esc(a.author)}</span></div>
       <div class="item-actions">${r.live?'<a target="_blank" rel="noopener" class="btn secondary" href="/blog/'+esc(r.live.slug)+'">Читать ↗</a>':''}<button type="button" class="btn" data-edit="${i}">Редактировать</button></div></div></article>`
     }).join('')}</div>`;
     root.querySelector('[data-new]').onclick=()=>edit({});
     root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(list[Number(b.dataset.edit)]));
   }catch(error){root.textContent=error.message}
 }
 function edit(record){
   const item=record.draft||record.live||{author:'Редакция BELIN',category:edition.topics[0]};
   const locked=Boolean(record.original||record.live);
   const dialog=document.createElement('dialog');
   dialog.className='je';
   const field=(title,key,max,rows=0,wide=false,placeholder='')=>`<label class="field ${wide?'wide':''}">${title}${rows?
     `<textarea name="${key}" rows="${rows}" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(item[key])}</textarea>`:
     `<input name="${key}" maxlength="${max}" value="${esc(item[key])}" placeholder="${esc(placeholder)}" ${locked&&key==='slug'?'readonly':''}>`}</label>`;
   const opts=(vals,key)=>vals.map(([value,name])=>`<option value="${esc(value)}" ${item[key]===value?'selected':''}>${esc(name)}</option>`).join('');
   dialog.innerHTML=`<form class="je-form"><div class="je-top"><h2>${record.id?'Редактировать статью':'Новая статья'}</h2><button type="button" class="btn secondary" data-close>Закрыть</button></div>
    <div class="je-body">
     <div class="fields">
      ${field('Заголовок','title',145,0,true)}
      ${field('Адрес после /blog/','slug',90,0,false,'kak-vybrat-sait')}
      <label class="field">Рубрика<select name="category">${opts(edition.topics.map(t=>[t,t]),'category')}</select></label>
      ${field('Автор','author',90)}
      <label class="field">Интерактивный блок<select name="widget">${opts([['','Без блока'],['budget','Калькулятор первого года · 20.12.2026'],['platform','Выбор платформы'],['leads','Проверка заявок'],['delivery','Проверка корзины'],['window','Проверка сметы окна'],['cities','Реклама хоккейной школы в двух городах']],'widget')}</select></label>
      ${field('Вводный абзац и текст в ленте','intro',480,3,true)}
      ${field('Описание для поиска и соцсетей','description',290,2,true)}
      ${field('Адрес обложки','cover',1024)}${field('Что изображено на обложке','alt',200)}
      <div class="field wide"><span>Изображения для публикации · до 4 МБ</span>
      <p class="notice">Файлы в медиатеке доступны по прямой ссылке сразу после загрузки. Загружайте только открытые материалы.</p>
      <div class="item-actions"><button type="button" class="btn secondary" data-upload="cover">Загрузить обложку</button><button type="button" class="btn secondary" data-upload="body">Вставить иллюстрацию</button></div>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden></div>
     </div>
     <label class="field">Текст статьи</label>
     <div class="je-format">${[['Раздел','## Название раздела'],['Подзаголовок','### Подзаголовок'],['Ссылка','[Текст ссылки](/services)'],['Выделение','**Важная мысль**'],['Врезка','> Примечание'],['Список','1. Первый пункт\n2. Второй пункт'],['Таблица','| Название | Цена |\n| Услуга | Сумма |'],['Подпись','~ Источник снимка'],['Место практикума','[[практикум]]']].map(([label,v])=>`<button type="button" data-insert="${esc(v)}">${label}</button>`).join('')}</div>
     <textarea aria-label="Текст статьи" class="je-text" name="body" rows="16" maxlength="48000" placeholder="## Заголовок раздела">${esc(item.body)}</textarea>
     <p class="notice">Каждая строка — отдельный абзац. Оглавление собирается из строк с ##. Кнопка «Место практикума» вставляет выбранный блок в текст. Без метки он появится в начале. Для встроенных практикумов сохраняйте порядок разделов. Виджет расчёта использует цены на дату статьи.</p>
     <details><summary>Предложение студии в конце материала</summary><div class="fields">
       ${field('Заголовок','ctaTitle',105,0,true)}${field('Пояснение','ctaText',360,2,true)}
       ${field('Текст кнопки','ctaAction',64)}${field('Путь на сайте','ctaURL',500,0,false,'/#contacts')}
     </div></details>
     ${record.live?'<button class="btn secondary" type="button" data-off>Снять с публикации</button>':''}
    </div>
    <div class="je-bottom"><p role="status"></p><div class="item-actions"><button type="button" class="btn secondary" data-preview>Предпросмотр</button><button type="button" class="btn secondary" data-save>Сохранить черновик</button><button class="btn" type="button" data-publish>${record.live?'Обновить на сайте':'Опубликовать'}</button></div></div>
   </form>`;
   document.body.append(dialog);
   const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),text=form.elements.body;
   let dirty=false,busy=false,target;
   form.onsubmit=e=>e.preventDefault();
   const changed=()=>{dirty=true;status.textContent='Есть несохранённые изменения'};
   form.oninput=changed;
   const guard=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
   window.addEventListener('beforeunload',guard);
   dialog.onclose=()=>{window.removeEventListener('beforeunload',guard);dialog.remove()};
   const close=()=>{if(!busy&&(!dirty||confirm('Закрыть без сохранения правок?')))dialog.close()};
   dialog.oncancel=e=>{e.preventDefault();close()};
   form.querySelector('[data-close]').onclick=close;
   function insert(value){
     const isInline=/^[*[]/.test(value);
     const offset=text.selectionStart,fragment=(isInline||!offset?'':'\n')+value+(isInline?'':'\n');
     text.setRangeText(fragment,offset,text.selectionEnd,'end');text.focus();changed();
   }
   for(const b of form.querySelectorAll('[data-insert]'))b.onclick=()=>insert(b.dataset.insert);
   const file=form.querySelector('input[type=file]');
   for(const b of form.querySelectorAll('[data-upload]'))b.onclick=()=>{target=b.dataset.upload;file.click()};
   async function run(label,fn){
     if(busy)return;
     busy=true;
     status.textContent=label;
     form.querySelectorAll('button').forEach(b=>b.disabled=true);
     try{await fn()}catch(err){status.textContent=err.message}finally{
       form.querySelectorAll('button').forEach(b=>b.disabled=false);busy=false;
     }
   }
   file.onchange=async()=>{
     const f=file.files[0];file.value='';
     if(!f)return;
     if(f.size>4*1024*1024){status.textContent='Выберите изображение до 4 МБ.';return}
     await run('Загружаем…',async()=>{
       const url=await uploadImage(f);
       if(target==='cover')form.elements.cover.value=url;
       else insert('![Описание иллюстрации]('+url+')');
       changed();
     });
   };
   const value=()=>Object.fromEntries(new FormData(form));
   form.querySelector('[data-preview]').onclick=()=>run('Готовим статью…',async()=>{
     const result=await send('/preview',{item:value()});
     const page=document.createElement('dialog');
     page.className='je-preview';
     page.innerHTML='<div class="je-top"><b>Предпросмотр</b><button type="button" class="btn secondary">Вернуться к тексту</button></div><iframe title="Предпросмотр статьи" sandbox="allow-scripts"></iframe>';
     dialog.append(page);page.querySelector('iframe').srcdoc=result.html;
     page.querySelector('button').onclick=()=>page.close();
     page.onclose=()=>page.remove();
     page.showModal();
     status.textContent=dirty?'Есть несохранённые изменения':'';
   });
   const save=action=>run('Сохраняем…',async()=>{
     const item=value();
     const q=action==='publish'?'Опубликовать статью «'+item.title+'» на belin.su?':action==='withdraw'?'Убрать статью с сайта и оставить её в черновиках? Сначала сохраните несохранённые правки.':'';
     if(q&&!confirm(q)){status.textContent='Действие отменено';return}
     if(action==='withdraw'&&dirty){status.textContent='Сохраните изменения как черновик перед снятием с публикации.';return}
     const payload={version:edition.version,id:record.id,action,item};
     form.querySelector('.je-body').inert=true;
     try{await send('',payload)}finally{form.querySelector('.je-body').inert=false}
     dirty=false;dialog.close();flash(action==='publish'?'Статья опубликована':action==='withdraw'?'Материал снят с публикации':'Черновик сохранён');
     await refresh();
   });
   form.querySelector('[data-save]').onclick=()=>save('draft');
   form.querySelector('[data-publish]').onclick=()=>save('publish');
   if(record.live)form.querySelector('[data-off]').onclick=()=>save('withdraw');
   dialog.showModal();
 }
 await refresh();
};
