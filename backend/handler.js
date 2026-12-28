import { apiRoute } from './routes/api.js';
import { json,HttpError } from './middleware/http.js';

// Vercel may expose the original route or the rewritten /api/index URL.
// The rewrite adds __route so both forms are handled without losing upload parameters.
export function requestUrl(req){
 const url=new URL(req.url || '/','http://localhost');
 if(url.pathname==='/api/index'||url.pathname==='/api/index.js'){
   const route=url.searchParams.get('__route') ?? req.query?.__route;
   const part=Array.isArray(route)?route.join('/'):route;
   if(typeof part==='string' && /^[a-zA-Z0-9_/-]+$/.test(part)){
      url.pathname='/api/'+part.replace(/^\/+/, '');
      url.searchParams.delete('__route');
      for(const [key,value] of Object.entries(req.query||{})){
         if(key!=='__route'&&!url.searchParams.has(key)&&typeof value==='string')url.searchParams.set(key,value);
      }
   }
 }
 return url;
}
export async function handleRequest(db,req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 try{
   const url=requestUrl(req);
   if(url.pathname==='/')return json(res,200,{ok:true,message:'Portfolio API. Visit /api/health.'});
   if(!url.pathname.startsWith('/api/'))throw new HttpError(404,'Route not found.');
   return await apiRoute(db,req,res,url);
 }catch(e){
   if(res.headersSent)return res.end();
   if(!e.status)console.error(e);
   return json(res,e.status||500,{error:e.status?e.message:'Unexpected server error.'});
 }
}
