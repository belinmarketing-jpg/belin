import {createClient} from '@supabase/supabase-js';
import {readJournal} from '../../lib/journal.mjs';
import {journalHTML,rss} from '../../lib/journal-html.mjs';

export function renderJournal(event,items,templates=[]){
 const uri=(event.path||'').replace(/^\/\.netlify\/functions\/journal(?=\/|$)/,'/blog').replace(/\/+$/,'');
 const slug=uri==='/blog'?'':uri.startsWith('/blog/')?uri.slice(6):'_missing';
 const feed=slug==='feed.xml',ok=feed||!slug||items.some(x=>x.slug===slug);
 const headers={'Content-Type':(feed?'application/rss+xml':'text/html')+'; charset=utf-8','Cache-Control':'no-store',
  'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' https:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
 if(!ok||feed)headers['X-Robots-Tag']='noindex';
 return {statusCode:ok?200:404,headers,body:event.httpMethod==='HEAD'?'':feed?rss(items):journalHTML(items,slug,null,templates)};
}

export async function handler(event){
 if(!['GET','HEAD'].includes(event.httpMethod))return {statusCode:405,headers:{Allow:'GET, HEAD'},body:''};
 try{
   const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
   const {articles}=await readJournal(db);
   const slug=event.path?.split('/').filter(Boolean).at(-1);
   let templates=[];
   if(event.httpMethod==='GET'&&articles.some(a=>a.slug===slug&&a.widget==='budget')){
     // Include only public catalog fields. The article keeps its dated examples if the catalog is unavailable.
     const list=await db.from('templates').select('title,price').eq('published',true).order('sort').order('id');
     if(!list.error)templates=list.data||[];
   }
   return renderJournal(event,articles,templates);
 }catch{
   return {statusCode:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Retry-After':'60'},body:'Журнал временно недоступен. Попробуйте через минуту.'};
 }
}
