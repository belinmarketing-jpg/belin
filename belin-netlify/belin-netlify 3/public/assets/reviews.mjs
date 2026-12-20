// Approved public byline format in the existing role field: role · company | /cases/slug.
// Consent records stay outside the public catalog.
export function renderReviews(container,{testimonials=[],projects=[]}){
  const cases=new Map(projects.filter(x=>x.published===true&&/^\/cases\/[a-z0-9-]+$/.test(x.url)).map(x=>[x.url,x.title]));
  const doc=container.ownerDocument, list=container.querySelector('div');
  list.replaceChildren();
  for(const item of testimonials){
    if(item.published!==true||!item.name?.trim()||!item.body?.trim())continue;
    const [byline,link]=String(item.role||'').split('|').map(x=>x.trim());
    const row=doc.createElement('figure'),quote=doc.createElement('blockquote'),caption=doc.createElement('figcaption');
    quote.textContent=item.body;
    caption.textContent=[item.name,byline].filter(Boolean).join(' · ');
    row.append(quote,caption);
    if(cases.has(link)){
      const a=doc.createElement('a');a.textContent='Кейс «'+cases.get(link)+'» ↗';a.href=link;
      row.append(a);
    }
    list.append(row);
  }
  container.hidden=!list.childElementCount;
}
if(typeof window!=='undefined')window.BELIN_PUBLIC_DATA?.then(data=>renderReviews(document.getElementById('reviews'),data)).catch(()=>{});
