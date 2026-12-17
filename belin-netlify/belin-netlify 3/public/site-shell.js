(() => {
  const head = document.querySelector('[data-site-header]');
  const menu = head?.querySelector('#primary');
  const key = head?.querySelector('.menu-key');
  if (!menu || !key) return;
  const compact = matchMedia('(max-width: 930px)');
  const toggle = open => {
    key.setAttribute('aria-expanded', String(open));
    key.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    key.hidden = !compact.matches;
    menu.hidden = compact.matches && !open;
    head.classList.toggle('expanded', open);
  };
  toggle(false);
  compact.addEventListener('change', () => toggle(false));
  key.addEventListener('click', () => toggle(menu.hidden));
  document.addEventListener('click', e => {
    if (!head.contains(e.target) || e.target.closest('a')) toggle(false);
  });
  document.addEventListener('focusin', e => { if (!head.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && compact.matches && !menu.hidden) { toggle(false); key.focus(); }
  });
  for (const a of menu.links || menu.querySelectorAll('a')) {
    if (a.pathname !== '/' && location.pathname.startsWith(a.pathname)) a.setAttribute('aria-current','page');
  }
  window.BELIN_PUBLIC_DATA?.then(data => document.dispatchEvent(new CustomEvent('belin:data',{detail:data}))).catch(()=>{});
})();
