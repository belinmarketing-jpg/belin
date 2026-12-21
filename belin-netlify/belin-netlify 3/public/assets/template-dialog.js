import {enquiryURL,templatePreview,templateKey,safeURL} from './storefront.mjs';

export function setupTemplateDialog(grid, getRows) {
  const dialog=document.querySelector('#template-dialog');
  if(!dialog?.showModal)return;
  const find=s=>dialog.querySelector(s),platform=find('#template-platform'),info=find('#template-platform-info');
  const screen=find('.template-screen'),devices=find('.template-devices');
  const labels={desktop:'на компьютере',tablet:'на планшете',mobile:'на телефоне'};
  let active=null,opener;
  function link(selector,url) {
    const node=find(selector);
    node.hidden=!url;
    if(url)node.href=url;else node.removeAttribute('href');
  }
  function showScreen(device){
    const src=templatePreview(active,device);
    screen.hidden=!src;
    screen.replaceChildren();
    if(!src)return;
    const image=document.createElement('img');
    image.alt=active.title+(active.preview_base?' '+labels[device]:'');
    image.addEventListener('error',()=>{
      if(image.parentElement===screen)screen.textContent='Изображение временно недоступно.';
    });
    screen.dataset.device=device;
    image.src=src;
    screen.append(image);
  }
  function price(){
    const native=platform.value==='BELIN';
    const strong=document.createElement('strong');
    strong.textContent=native?(active.price||'По запросу'):'Адаптация для '+platform.value;
    const note=native?(active.setup||'Наполнение, подключение редактора и условия поддержки согласуем для этого шаблона.'):'Отдельно оценим перенос функций и контента, сроки и стоимость запуска.';
    info.replaceChildren(strong,document.createElement('br'),document.createTextNode(note));
    link('#template-enquire',enquiryURL('template',active.title+' — '+platform.value));
  }
  function fill(){
    find('#template-modal-title').textContent=active.title;
    find('.template-dialog-header p').textContent=active.category||'Шаблон сайта';
    find('.template-order > p').textContent=active.description||'Расскажем о составе и настройках шаблона.';
    const demo=safeURL(active.demo_url),details=safeURL(active.details_url);
    link('[data-template-demo]',demo);
    link('[data-template-page]',details!==demo?details:'');
    devices.hidden=!active.preview_base;
    const visual=find('.template-visual');
    visual.hidden=!(templatePreview(active)||details||demo);
    showScreen(devices.hidden?'desktop':find('[name=template-device]:checked').value);
    price();
  }
  grid.addEventListener('click',event=>{
    const card=event.target.closest('[data-template]'),control=event.target.closest('a,button');
    if(!card||dialog.open||(control&&!control.hasAttribute('data-template-details'))||event.defaultPrevented||
       event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const row=getRows().find(t=>templateKey(t)===card.dataset.template);
    if(!row)return;
    event.preventDefault();
    active=row;
    opener=control||card.querySelector('[data-template-details]');
    platform.value='BELIN';
    find('[name=template-device][value=desktop]').checked=true;
    fill();
    dialog.showModal();
    dialog.scrollTop=0;
    document.dispatchEvent(new CustomEvent('belin:goal',{detail:{action:'template_view'}}));
  });
  find('.template-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(opener?.isConnected)opener.focus({preventScroll:true});
    else [...grid.querySelectorAll('[data-template]')].find(el=>el.dataset.template===templateKey(active))?.querySelector('[data-template-details]')?.focus({preventScroll:true});
    active=null;
  });
  devices.addEventListener('change',event=>showScreen(event.target.value));
  platform.addEventListener('change',price);
  return ()=>{
    if(!active||!dialog.open)return;
    const row=getRows().find(t=>templateKey(t)===templateKey(active));
    if(!row)return dialog.close();
    active=row;
    fill();
  };
}
