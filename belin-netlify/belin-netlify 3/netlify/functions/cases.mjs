import {readJournal} from '../../lib/journal.mjs';
import {createClient} from '@supabase/supabase-js';
import {readPortfolio} from '../../lib/portfolio.mjs';
import {html,sitemap} from '../../lib/portfolio-html.mjs';
export function respond(event,items,articles=[]){
  const uri=(event.path||'').replace(/^\/\.netlify\/functions\/cases(?=\/|$)/,'/cases').replace(/\/+$/,'');
  const xml=uri==='/sitemap.xml'||uri==='/cases/_map.xml';
  const slug=uri==='/cases'?'':uri.slice('/cases/'.length);
  const headers={'Content-Type':(xml?'application/xml':'text/html')+'; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY'};
  const ok=xml||!slug||items.some(c=>c.slug===slug);
  return {statusCode:ok?200:404,headers,body:event.httpMethod==='HEAD'?'':xml?sitemap(items,articles):html(items,slug)};
}
export async function handler(event){
  if(!['GET','HEAD'].includes(event.httpMethod))return {statusCode:405,headers:{Allow:'GET, HEAD'},body:''};
  try{
    const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const map=/\/(sitemap|_map)\.xml\/?$/.test(event.path);
    const [portfolio,magazine]=await Promise.all([readPortfolio(db),map?readJournal(db):null]);
    return respond(event,portfolio.visible,magazine?.articles);
  }catch{
    // Do not republish withdrawn work from the bundled baseline during an outage.
    return {statusCode:503,headers:{'Content-Type':'text/plain; charset=utf-8','Retry-After':'60','Cache-Control':'no-store'},body:'Портфолио временно недоступно. Попробуйте через минуту.'};
  }
}
