import { body,json,HttpError } from '../middleware/http.js';
import { login,logout,requireAdmin,checkOrigin } from '../middleware/auth.js';
import { publicContent,adminContent,saveSection } from '../controllers/portfolio.js';
import { upload,download,uploadEducation,educationDownload,mediaList,mediaDelete } from '../controllers/files.js';
import { identityStatus, unlockIdentity, lockIdentity, uploadIdentity, downloadIdentity, deleteIdentity } from '../controllers/identity.js';
export async function apiRoute(db,req,res,url){
 const p=url.pathname,m=req.method;
 checkOrigin(req);
 if(m==='GET'&&p==='/api/health')return json(res,200,{ok:true});
 if(m==='GET'&&p==='/api/portfolio')return publicContent(db,res);
 if(m==='GET'&&/^\/api\/files\/[a-f0-9-]{36}$/.test(p))return download(db,req,res,p.split('/').pop(),url.searchParams);
 if(m==='GET'&&/^\/api\/education-files\/[a-f0-9-]{36}$/.test(p))return educationDownload(db,res,p.split('/').pop(),url.searchParams);
 if(m==='POST'&&p==='/api/admin/login'){await login(db,req,res,await body(req,10000));return json(res,200,{ok:true});}
 if(p.startsWith('/api/admin/')){
   await requireAdmin(db,req);
   if(m==='GET'&&p==='/api/admin/session')return json(res,200,{ok:true});
   if(m==='POST'&&p==='/api/admin/logout'){await logout(db,req,res);return json(res,200,{ok:true});}
   if(m==='GET'&&p==='/api/admin/content')return adminContent(db,res);
   if(m==='PUT'&&/^\/api\/admin\/content\/[a-z]+$/.test(p))return saveSection(db,req,res,p.split('/').pop());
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
