import {publicNext,adminNext,audit,notify} from '../next/routes.js';
import {createHash,randomUUID} from 'node:crypto';
import {config} from '../config/env.js';
import { body,json,HttpError } from '../middleware/http.js';
import { login,logout,requireAdmin,checkOrigin } from '../middleware/auth.js';
import { publicContent,adminContent,saveSection } from '../controllers/portfolio.js';
import { upload,download,uploadEducation,educationDownload,mediaList,mediaDelete } from '../controllers/files.js';
import { identityStatus, unlockIdentity, lockIdentity, uploadIdentity, downloadIdentity, deleteIdentity } from '../controllers/identity.js';
const limit=async(db,req,type,max)=>{const now=Date.now(),bucket=Math.floor(now/60000);const ip=(config.vercel?req.headers['x-vercel-forwarded-for']:null)||req.socket?.remoteAddress||'unknown';const key=createHash('sha256').update(type+':'+String(ip)+':'+bucket).digest('hex');if(await db.recordLoginAttempt(key,(bucket+1)*60000)>max)throw new HttpError(429,'Too many requests. Try again in a minute.');};
const smallText=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new HttpError(400,'Invalid text.');return v.trim()};
const classify=t=>/casino|lottery|guaranteed money/i.test(t)?'Possible spam':/hiring|recruit|interview|job|vacancy/i.test(t)?'Recruiter':/website|budget|quote|client|project/i.test(t)?'Potential client':'General inquiry';
const events=new Set(['visit','resume','project','template','assistant','match','contact']);
export async function apiRoute(db,req,res,url){
 const p=url.pathname,m=req.method;
 checkOrigin(req);
 if(p.startsWith('/api/next/')||p.startsWith('/api/client/')){await publicNext(db,req,res,url,limit);if(res.headersSent)return;throw new HttpError(404,'Route not found.');}
 if(m==='GET'&&p==='/api/health')return json(res,200,{ok:true});
 if(m==='POST'&&p==='/api/analytics'){
  await limit(db,req,'analytics',60);
  const {event}=await body(req,1000);
  if(!events.has(event))throw new HttpError(400,'Unknown event.');
  const c=await db.getContent();if(c.extras.analytics)await db.trackEvent(new Date().toISOString().slice(0,10),event);
  return json(res,200,{ok:true});
 }
 if(m==='POST'&&p==='/api/inquiry'){
  await limit(db,req,'inquiry',4);const data=await db.getContent();if(!data.extras.inbox)throw new HttpError(404,'Contact form disabled.');
  const v=await body(req,12000);const name=smallText(v.name,100),email=smallText(v.email,200),message=smallText(v.message,2000);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||v.consent!==true)throw new HttpError(400,'Valid email and consent are required.');
  await db.addInquiry({id:randomUUID(),at:new Date().toISOString(),name,email,message,category:data.ai.features.lead?classify(message):'General inquiry'});await notify('New portfolio inquiry','A new inquiry is waiting in the authenticated admin inbox.');return json(res,201,{ok:true});
 }
 if(m==='POST'&&p==='/api/chatlog'){
  await limit(db,req,'chatlog',10);const data=await db.getContent();if(!data.ai.enabled||!data.ai.features.twin||!data.ai.chatLogging)throw new HttpError(404,'Chat history disabled.');
  const v=await body(req,12000);const question=smallText(v.question,700),answer=smallText(v.answer,4000);
  if(v.consent!==true||/password|aadhaar|\bpan\b|secret|token|आधार|पासवर्ड|\d{10,}|[^\s@]+@[^\s@]+\.[^\s@]+/i.test(question))throw new HttpError(400,'Chat not eligible for history.');
  await db.addChat({at:new Date().toISOString(),question,answer});return json(res,201,{ok:true});
 }
 if(m==='GET'&&p==='/api/portfolio')return publicContent(db,res);
 if(m==='GET'&&/^\/api\/files\/[a-f0-9-]{36}$/.test(p))return download(db,req,res,p.split('/').pop(),url.searchParams);
 if(m==='GET'&&/^\/api\/education-files\/[a-f0-9-]{36}$/.test(p))return educationDownload(db,res,p.split('/').pop(),url.searchParams);
 if(m==='POST'&&p==='/api/admin/login'){await login(db,req,res,await body(req,10000));return json(res,200,{ok:true});}
 if(p.startsWith('/api/admin/')){
   const principal=await requireAdmin(db,req);
   if(p.startsWith('/api/admin/next/'))return adminNext(db,req,res,url,principal);
   const editorSections=['appearance','advanced','seo','extras','projects','templates','hero','about','skills','experience','contact','profile','ai'];
   if(principal.role==='editor'&&!(p==='/api/admin/session'||p==='/api/admin/logout'||p==='/api/admin/content'&&m==='GET'||p==='/api/admin/upload'&&m==='POST'||m==='PUT'&&p.startsWith('/api/admin/content/')&&editorSections.includes(p.split('/').pop())))throw new HttpError(403,'Editor permission denied.');
   if(principal.role!=='owner'&&p.startsWith('/api/admin/identity'))throw new HttpError(403,'Owner permission required.');
   if(m==='GET'&&p==='/api/admin/session')return json(res,200,{ok:true});
   if(m==='POST'&&p==='/api/admin/logout'){await logout(db,req,res);return json(res,200,{ok:true});}
   if(m==='GET'&&p==='/api/admin/inbox')return json(res,200,await db.listInquiries());
   if(m==='DELETE'&&/^\/api\/admin\/inbox\/[a-f0-9-]{36}$/.test(p)){await db.deleteInquiry(p.split('/').pop());return json(res,200,{ok:true});}
   if(m==='GET'&&p==='/api/admin/chatlogs')return json(res,200,await db.listChats());
   if(m==='DELETE'&&p==='/api/admin/chatlogs'){await db.clearChats();return json(res,200,{ok:true});}
   if(m==='GET'&&p==='/api/admin/analytics')return json(res,200,await db.getAnalytics());
   if(m==='GET'&&p==='/api/admin/history')return json(res,200,await db.getHistory());
   if(m==='GET'&&p==='/api/admin/content')return adminContent(db,res,principal);
   if(m==='PUT'&&/^\/api\/admin\/content\/[a-z]+$/.test(p))return saveSection(db,req,res,p.split('/').pop(),principal);
   if(m==='GET'&&p==='/api/admin/media')return mediaList(db,res);
   if(m==='DELETE'&&/^\/api\/admin\/media\/[a-f0-9-]{36}$/.test(p))return mediaDelete(db,res,p.split('/').pop());
   if(m==='POST'&&p==='/api/admin/education/upload')return uploadEducation(db,req,res);
   if(m==='GET'&&/^\/api\/admin\/education-files\/[a-f0-9-]{36}$/.test(p))return educationDownload(db,res,p.split('/').pop(),url.searchParams,true);
   if(m==='GET'&&p==='/api/admin/identity')return identityStatus(db,req,res);
   if(m==='POST'&&p==='/api/admin/identity/unlock')return unlockIdentity(db,req,res);
   if(m==='POST'&&p==='/api/admin/identity/lock')return lockIdentity(db,req,res);
   if(/^\/api\/admin\/identity\/(aadhaar|pan)-(front|back)$/.test(p)){
     const slot=p.split('/').pop();
     if(m==='POST')return uploadIdentity(db,req,res,slot);
     if(m==='GET')return downloadIdentity(db,req,res,slot,url.searchParams);
     if(m==='DELETE')return deleteIdentity(db,req,res,slot);
   }
   if(m==='POST'&&p==='/api/admin/upload')return upload(db,req,res,url.searchParams);
 }
 throw new HttpError(404,'API route not found.');
}
