(() => {
  const form = document.getElementById('lead-form');
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const template = params.get('template')?.slice(0,100);
  const service = params.get('service')?.slice(0,100);
  const reference=params.get('reference');
  if (reference && /^[a-z0-9-]{1,84}$/.test(reference) && !template && !service && !form.elements.message.value){
    form.elements.message.value='Хочу обсудить проект по примеру https://belin.su/cases/'+reference+'. ';
  }
  const choice = template || service;
  if (choice) {
    const value = (template ? 'Шаблон: ' : 'Услуга: ') + choice;
    const option = document.createElement('option');
    option.value = value.slice(0,100); option.textContent = value;
    form.elements.service.append(option); form.elements.service.value = option.value;
    const message = form.elements.message;
    const initial = 'Интересует ' + (template ? 'шаблон ' : 'услуга ') + choice + '.';
    if (!message.value) {
      message.value = initial;
      if (template) {
        Promise.all([import('./storefront.mjs'), window.BELIN_PUBLIC_DATA?.catch(() => null)])
          .then(([{mergeTemplates},data]) => {
            const item = mergeTemplates(data?.templates).find(t => choice === t.title || choice === t.title + ' — BELIN');
            if (item && message.value === initial && form.elements.service.value === option.value) {
              const {start,monthly}=item.annual;
              message.rows=Math.max(message.rows,5);
              const total=(start+12*monthly).toLocaleString('ru-RU',{useGrouping:'always'}).replace(/[\u00a0\u202f]/g,' ');
              message.value = initial + ' Запуск за ' + item.price + ', сопровождение ' + monthly + ' ₽ в месяц. За первый год без дополнительной адаптации — ' + total + ' ₽.';
            }
          }).catch(() => {});
      }
    }
  }
  document.querySelectorAll('a[data-enquiry]').forEach(link => {
    link.addEventListener('click', () => {
      const value = link.dataset.enquiry;
      if ([...form.elements.service.options].some(option => option.value === value)) {
        form.elements.service.value = value;
      }
    });
  });
  const mail = document.getElementById('enquiry-email');
  if (mail) mail.href = 'mailto:belin@belin.su?subject=' + encodeURIComponent(choice ? 'BELIN — ' + choice : 'Обсудить проект с BELIN');
})();
