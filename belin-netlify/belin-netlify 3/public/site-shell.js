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
  const pictures=['/assets/cases/people-team.webp','/assets/cases/kadro-desktop.jpg','/assets/clean-preview-desktop.webp','/assets/studio-form-480.webp','/assets/cases/platform-editor.webp'];
  menu.querySelectorAll('a').forEach((a,i)=>{
    const update=()=>{if(head.classList.contains('expanded')&&!compact.matches)preview.src=pictures[i]||pictures[0]};
    a.addEventListener('focus',update);a.addEventListener('pointerenter',update);
  });
  const scroll=()=>head.classList.toggle('scrolled',scrollY>45);
  scroll();window.addEventListener('scroll',scroll,{passive:true});
  toggle(false);
  compact.addEventListener('change', () => toggle(false));
  key.addEventListener('click', () => {
    const open=key.getAttribute('aria-expanded')!=='true';
    toggle(open);if(open&&!compact.matches)preview.src=pictures[0];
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
