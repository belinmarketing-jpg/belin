// Bridge the reviewed publication to the existing, authenticated services editor.
// Retire this bridge after the same list has been stored in the production database.
// Reads never write. Only the exact published rows from the previous import qualify.
import catalog from '../data/public-catalog.json' with {type:'json'};

const imported = '2026-10-10T18:40:34.9987+00:00';
const prior = new Map([
  [1, "50 500 ₽"],
  [2, "106 000 ₽"],
  [3, "143 500 ₽"],
  [4, "212 000 ₽"],
  [5, "276 000 ₽"],
  [41, "59 500 — 55 500 ₽"],
  [42, "49 500 ₽"],
  [43, "57 500 ₽"],
  [44, "85 500 ₽"],
  [46, "154 000 ₽"],
  [52, "65 000 ₽ / мес"]
]);
const reviewed = new Map(catalog.services.filter(r=>prior.has(r.id)).map(r=>[r.id,r]));

export function publishedService(row, editor=false) {
  const expected=reviewed.get(row.id);
  if (!expected || row.published!==true || row.price!==prior.get(row.id) ||
      row.title!==expected.title || row.category!==expected.category ||
      row.price_note!==expected.price_note || row.created_at!==imported) return row;
  return {...row, price:expected.price, ...(editor ? {storedPrice:row.price} : {})};
}

// Used only after the usual admin check. Never overwrite a simultaneous CMS edit.
export async function storePublishedPrice(db, id, price) {
  const expected=reviewed.get(id);
  if (!expected || price!==expected.price) return false;
  const {data,error}=await db.from('services').update({price})
    .eq('id',id).eq('title',expected.title).eq('category',expected.category)
    .eq('created_at',imported).eq('published',true).eq('price_note',expected.price_note)
    .eq('price',prior.get(id)).select('id,price').maybeSingle();
  if (error) throw error;
  return data?.id===id && data.price===price;
}
