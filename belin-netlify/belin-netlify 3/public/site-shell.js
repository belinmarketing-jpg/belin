(() => {
  const head = document.querySelector('[data-site-header]');
  const menu = head?.querySelector('#primary');
  const key = head?.querySelector('.menu-key');
  if (!menu || !key) return;
  const compact = matchMedia('(max-width: 930px)');
  const toggle = open => {
    key.setAttribute('aria-expanded', String(open));
    key.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    key.hidden = false;
    menu.hidden = compact.matches && !open;
    head.classList.toggle('expanded', open);
  };
  const preview=document.createElement('img');
  preview.className='menu-preview';preview.alt='';menu.append(preview);
  const pictures=['/assets/cases/people-team.webp','/assets/cases/kadro-desktop.jpg','/assets/template-wordmark.svg','/assets/studio-form-480.webp','/assets/journal/budget-720.webp','/assets/cases/platform-editor.webp'];
  menu.querySelectorAll('a').forEach((a,i)=>{
    const update=()=>{if(head.classList.contains('expanded')&&!compact.matches){preview.classList.toggle('template-menu-mark',a.pathname==='/templates');preview.src=pictures[i]||pictures[0]}};
    a.addEventListener('focus',update);a.addEventListener('pointerenter',update);
  });
  const scroll=()=>head.classList.toggle('scrolled',scrollY>45);
  scroll();window.addEventListener('scroll',scroll,{passive:true});
  toggle(false);
  compact.addEventListener('change', () => toggle(false));
  key.addEventListener('click', () => {
    const open=key.getAttribute('aria-expanded')!=='true';
    toggle(open);if(open&&!compact.matches){preview.classList.remove('template-menu-mark');preview.src=pictures[0]}
  });
  document.addEventListener('click', e => {
    if (!head.contains(e.target) || e.target.closest('a')) toggle(false);
  });
  document.addEventListener('focusin', e => { if (!head.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && head.classList.contains('expanded')) { toggle(false); key.focus(); }
  });
  for (const a of menu.links || menu.querySelectorAll('a')) {
    if (a.pathname !== '/' && location.pathname.startsWith(a.pathname)) a.setAttribute('aria-current','page');
  }
  window.BELIN_PUBLIC_DATA?.then(data => document.dispatchEvent(new CustomEvent('belin:data',{detail:data}))).catch(()=>{});
})();

// Local conversion signals only. The optional analytics adapter must not receive form data.
(() => {
  const track = action => document.dispatchEvent(new CustomEvent('belin:goal',{detail:{action}}));
  if(document.querySelector('.pf-story'))track('case_view');
  document.addEventListener('belin:case',()=>track('case_view'));
  document.addEventListener('belin:submitted',()=>track('lead_success'));
  document.addEventListener('toggle',event=>{
    if(event.target.matches?.('details.rate[open]'))track('service_open');
  },true);
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href]');
    if(!a)return;
    if(a.hasAttribute('data-template-order')||a.origin===location.origin&&a.pathname==='/'&&a.search&&new URLSearchParams(a.search).has('template'))track('template_order_start');
    else if(!event.defaultPrevented&&(a.hasAttribute('data-template-page')||a.hasAttribute('data-template-details'))&&a.origin===location.origin&&/^\/templates\/[^/]+\/?$/.test(a.pathname))track('template_details_click');
    else if(a.hasAttribute('data-template-demo'))track('template_demo_click');
    else if(a.protocol==='tel:')track('phone_click');
    else if(a.protocol==='mailto:')track('email_click');
    else if(a.hostname==='t.me'||a.protocol==='tg:')track('telegram_click');
    else if(a.origin===location.origin && /^\/templates\/[^/]+\/demo\/?$/.test(a.pathname))track('template_demo_click');
  });
  const form=document.querySelector('#lead-form');
  form?.addEventListener('input',()=>track('enquiry_start'),{once:true});
})();
