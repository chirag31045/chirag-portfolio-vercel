import {randomUUID} from 'node:crypto';
import {factoryAdmin,factoryClient,factoryPublic,factoryPublicUrls} from './factory.js';
import {body,json,HttpError} from '../middleware/http.js';
import {config} from '../config/env.js';
import {login,logout,requireClient} from '../middleware/auth.js';
import {records,nextDefaults} from './config.js';
import {validateRecord,publicAdvanced,due,text,obj,email,id,choice,number} from './validate.js';
import {accountId,passwordHash,hash,totpAt,sealMfa} from './security.js';
const now=()=>new Date().toISOString();
const fail=(status,message)=>{throw new HttpError(status,message)};
const getSettings=async db=>publicAdvanced((await db.getContent()).advanced||nextDefaults);
const save=async(db,kind,raw,recordId=randomUUID())=>{
 const value=validateRecord(kind,raw);
 if(value.clientId&&!await db.getRecord('clients',value.clientId))fail(400,'Select an existing client.');
 const old=await db.getRecord(kind,recordId);
 const record={...value,id:recordId,kind,createdAt:old?.createdAt||now(),updatedAt:now()};
 await db.putRecord(kind,recordId,record);return record;
};
export async function audit(db,principal,action,target){try{const entry={id:randomUUID(),action,target,actor:principal?.email||'Owner',role:principal?.role||'owner',updatedAt:now()};await db.putRecord('activity',entry.id,entry);}catch(e){console.error('Activity log write failed');}}
export async function notify(subject,message){
 if(!process.env.SMTP_HOST||!process.env.SMTP_TO||!process.env.SMTP_FROM)return 'not-configured';
 try{const {default:nodemailer}=await import('nodemailer');const port=Number(process.env.SMTP_PORT||587);const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD||''}:undefined,connectionTimeout:4000,greetingTimeout:4000,socketTimeout:6000});await transport.sendMail({from:process.env.SMTP_FROM,to:process.env.SMTP_TO,subject,text:message});transport.close();return 'sent'}catch(e){console.error('Notification email failed');return 'failed'}
}
const xml=s=>String(s||'').replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]));
const xmlResponse=(res,value)=>{res.writeHead(200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'});res.end(value)};
const safeOrigin=req=>config.origin||'http://localhost:5173';
const pushConfigured=()=>!!(process.env.VAPID_PUBLIC_KEY&&process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT);
const pushShape=v=>{obj(v);let u;try{u=new URL(v.endpoint)}catch{fail(400,'Invalid subscription.')}if(u.protocol!=='https:'||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))||u.port||u.username||u.password)fail(400,'Unsupported push service.');const p256dh=text(v.keys?.p256dh,160,true),auth=text(v.keys?.auth,80,true);if(!/^[A-Za-z0-9_-]+={0,2}$/.test(p256dh)||! /^[A-Za-z0-9_-]+={0,2}$/.test(auth))fail(400,'Invalid push keys.');return {endpoint:u.href,keys:{p256dh,auth}}};
export async function publicNext(db,req,res,url,limit){
 const p=url.pathname,m=req.method;
 if(p.startsWith('/api/next/portfolios/'))return factoryPublic(db,req,res,url);
 if(p==='/api/client/login'&&m==='POST'){const a=await getSettings(db);if(!a.features.clientPortal)fail(404,'Client portal disabled.');await login(db,req,res,await body(req,10000),true);return json(res,200,{ok:true});}
 if(p==='/api/client/logout'&&m==='POST'){await logout(db,req,res,true);return json(res,200,{ok:true});}
 if(p.startsWith('/api/client/')){const a=await getSettings(db);if(!a.features.clientPortal)fail(404,'Client portal disabled.');const s=await requireClient(db,req);const client=await db.getRecord('clients',s.clientId);if(!client)fail(403,'Client account unavailable.');
  if(p==='/api/client/portfolios'||p.startsWith('/api/client/portfolios/'))return factoryClient(db,req,res,url,s);
  if(p==='/api/client/dashboard'&&m==='GET'){const data={client:{name:client.name,company:client.company}};for(const kind of ['clientprojects','quotes','invoices','bookings','tickets','proposals'])data[kind]=(await db.listRecords(kind)).filter(x=>x.clientId===s.clientId&&(x.status!=='Draft'));return json(res,200,data);}
  if(p==='/api/client/ticket'&&m==='POST'){await limit(db,req,'client-ticket',8);const v=await body(req,12000);return json(res,201,await save(db,'tickets',{title:v.title,clientId:s.clientId,message:v.message,priority:v.priority||'Normal',status:'Open',reply:''}));}
  fail(404,'Client route not found.');
 }
 if(m==='GET'&&['/api/next/sitemap','/api/next/rss'].includes(p)){const data=await db.getContent(),a=publicAdvanced(data.advanced),origin=safeOrigin(req);if(p.endsWith('sitemap'))return xmlResponse(res,'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+xml(origin+'/')+'</loc></url>'+a.pages.map(x=>'<url><loc>'+xml(origin+'/page/'+x.slug)+'</loc></url>').join('')+(await factoryPublicUrls(db)).map(slug=>'<url><loc>'+xml(origin+'/portfolio/'+slug)+'</loc></url>').join('')+'</urlset>');return xmlResponse(res,'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+xml(data.profile.name+' articles')+'</title><link>'+xml(origin)+'</link><description>Portfolio articles</description>'+data.extras.blogs.filter(x=>x.published&&due(x.publishAt)).map(x=>'<item><title>'+xml(x.title)+'</title><description>'+xml(x.body)+'</description><link>'+xml(origin+'/#blog')+'</link><guid isPermaLink="false">'+xml(x.id)+'</guid></item>').join('')+'</channel></rss>');}
 if(m==='POST'&&['/api/next/booking','/api/next/feedback','/api/next/form'].includes(p)){
  await limit(db,req,'next-public-form',4);const a=await getSettings(db),v=await body(req,24000);if(v.consent!==true)fail(400,'Consent is required.');
  let record,kind;if(p.endsWith('booking')){if(!a.features.booking)fail(404,'Booking disabled.');const service=a.services.find(s=>s.id===v.service);if(!service)fail(400,'Choose an available service.');kind='bookings';record=await save(db,kind,{name:v.name,email:v.email,service:service.name,date:v.date,time:v.time,status:'Requested',message:v.message||'',clientId:''});}
  else if(p.endsWith('feedback')){if(!a.features.feedback)fail(404,'Feedback disabled.');kind='feedback';record=await save(db,kind,{name:v.name,email:v.email||'',message:v.message,rating:v.rating,permission:v.publishConsent===true?'Permission to publish':'Private only',status:'New'});}
  else{if(!a.form.enabled)fail(404,'Form disabled.');const answers=obj(v.answers),lines=a.form.fields.map(f=>{const val=text(String(answers[f.id]??''),1500,f.required);if(f.type==='select'&&val&&!f.options.includes(val))fail(400,'Select a listed option.');if(f.type==='number'&&val&&!Number.isFinite(Number(val)))fail(400,'Enter a number.');return f.label+': '+val});kind='customforms';record=await save(db,kind,{name:v.name,email:v.email,message:lines.join('\n')||'No optional fields.',status:'New'});}
  const notification=await notify('Portfolio '+kind+' submission','New '+kind+' submission. Review it in your authenticated Portfolio Admin.\nReference: '+record.id);return json(res,201,{ok:true,id:record.id,notification});
 }
 if(p==='/api/next/push-key'&&m==='GET'){const a=await getSettings(db);return json(res,200,{enabled:a.features.push&&pushConfigured(),key:a.features.push&&pushConfigured()?process.env.VAPID_PUBLIC_KEY:null});}
 if(p==='/api/next/push'&&['POST','DELETE'].includes(m)){await limit(db,req,'push',8);const a=await getSettings(db);if(m==='POST'&&(!a.features.push||!pushConfigured()))fail(404,'Push disabled or not configured.');const v=await body(req,5000),subscription=pushShape(v),sid=hash(subscription.endpoint);if(m==='POST')await db.putRecord('push',sid,{subscription,updatedAt:now()});else await db.deleteRecord('push',sid);return json(res,200,{ok:true});}
 if(p==='/api/next/metric'&&m==='POST'){await limit(db,req,'next-metric',60);const d=await db.getContent();if(!d.extras.analytics)return json(res,200,{ok:true});const v=await body(req,3000),date=now().slice(0,10);const event=choice(v.event,['visit','project','resume','click','performance']);
  await db.trackEvent(date,'next_'+event);
  if(event==='visit'){const device=choice(v.device,['mobile','tablet','desktop','unknown']),browser=choice(v.browser,['Chrome','Edge','Firefox','Safari','Other']);await db.trackEvent(date,'device_'+device);await db.trackEvent(date,'browser_'+browser);const country=String(req.headers['x-vercel-ip-country']||'').toUpperCase();if(config.vercel&&/^[A-Z]{2}$/.test(country))await db.trackEvent(date,'country_'+country);}
  if(event==='project'){const project=d.projects.find(x=>x.id===v.projectId&&x.published!==false);if(project)await db.trackEvent(date,'project_'+hash(project.id).slice(0,12));}
  if(event==='click')await db.trackEvent(date,'click_'+choice(v.target,['navigation','contact','project','resume','booking','external']));
  if(event==='performance')await db.trackEvent(date,'performance_'+choice(v.bucket,['fast','moderate','slow']));
  return json(res,200,{ok:true});}
 return null;
}
export async function adminNext(db,req,res,url,principal){
 const m=req.method,p=url.pathname;if(!p.startsWith('/api/admin/next/'))return null;
 if(p==='/api/admin/next/session'&&m==='GET')return json(res,200,{role:principal.role,email:principal.email,mfa:principal.role==='owner'?!!process.env.ADMIN_TOTP_SECRET:undefined});
 if(principal.role==='editor')fail(403,'Editor permissions do not include private workspace records.');
 if(p==='/api/admin/next/portfolios'||p.startsWith('/api/admin/next/portfolios/'))return factoryAdmin(db,req,res,url,principal,audit);
 if(p==='/api/admin/next/config'&&m==='GET')return json(res,200,{email:!!(process.env.SMTP_HOST&&process.env.SMTP_FROM&&process.env.SMTP_TO),push:pushConfigured(),origin:config.origin});
 if(p==='/api/admin/next/activity'&&m==='GET')return json(res,200,await db.listRecords('activity'));
 if(p==='/api/admin/next/analytics'&&m==='GET'){const data=await db.getContent();return json(res,200,{days:await db.getAnalytics(),projects:data.projects.map(x=>({name:x.title,key:'project_'+hash(x.id).slice(0,12)}))});}
 if(p==='/api/admin/next/push'&&m==='POST'){if(!pushConfigured())fail(503,'Configure VAPID keys first.');const v=await body(req,3000),title=text(v.title,80,true),message=text(v.message,250,true);const {default:webpush}=await import('web-push');webpush.setVapidDetails(process.env.VAPID_SUBJECT,process.env.VAPID_PUBLIC_KEY,process.env.VAPID_PRIVATE_KEY);let sent=0,failed=0;const subscriptions=(await db.listRecords('push')).slice(0,100);await Promise.all(subscriptions.map(async r=>{try{await webpush.sendNotification(pushShape(r.subscription),JSON.stringify({title,message}),{TTL:3600,timeout:5000});sent++}catch(e){failed++;if([404,410].includes(e.statusCode))await db.deleteRecord('push',r.id);}}));await audit(db,principal,'Send push','Subscribers');return json(res,200,{sent,failed,total:subscriptions.length});}
 if(p.startsWith('/api/admin/next/accounts')){
  if(principal.role!=='owner')fail(403,'Owner permission required.');
  const accounts=async()=> (await db.listRecords('accounts')).map(a=>({id:a.id,email:a.email,role:a.role,clientId:a.clientId||'',mfa:!!(a.mfaCipher||a.totpSecret),updatedAt:a.updatedAt||''}));
  if(m==='GET'&&p==='/api/admin/next/accounts')return json(res,200,await accounts());
  if(m==='GET'&&p==='/api/admin/next/accounts/setup'){
   const rows=await accounts(),clients=await db.listRecords('clients');
   return json(res,200,{accounts:rows,clients:clients.map(c=>({id:c.id,name:c.name})),authenticatorAvailable:Buffer.from(process.env.ACCOUNT_MFA_KEY||'','base64').length===32});
  }
  if(m==='POST'&&p==='/api/admin/next/accounts'){
   const v=obj(await body(req,10000));
   let address;try{address=email(v.email)}catch{fail(400,'Enter a valid email address.');}
   const role=choice(v.role,['admin','editor','client']),aid=accountId(address);
   if(address===config.email)fail(409,'This address is already used by the portfolio owner.');
   if(await db.getRecord('accounts',aid))fail(409,'An account with this email already exists.');
   const clientId=role==='client'?String(v.clientId||''):'';
   if(role==='client'&&(!/^[a-zA-Z0-9_-]{1,96}$/.test(clientId)||!await db.getRecord('clients',clientId)))fail(400,'Select an existing client from Business workspace > Clients.');
   const secret=text(v.totpSecret||'',100).replace(/\s|=/g,'').toUpperCase();
   if(secret&&!totpAt(secret,Math.floor(Date.now()/30000)))fail(400,'Invalid authenticator secret.');
   const record={email:address,role,clientId,passwordHash:passwordHash(v.password),mfaCipher:sealMfa(secret),disabled:false,authVersion:randomUUID(),updatedAt:now()};
   if(!await db.createRecord('accounts',aid,record))fail(409,'An account with this email already exists.');
   await audit(db,principal,'Create account',role);return json(res,201,{ok:true});
  }
  const match=p.match(/^\/api\/admin\/next\/accounts\/([a-f0-9]{64})$/);
  if(match&&m==='DELETE'){if(!await db.deleteRecord('accounts',match[1]))fail(404,'Account not found. Refresh the account list.');await audit(db,principal,'Revoke account','Account');return json(res,200,{ok:true});}
  fail(404,'Account route not found.');
 }
 const match=p.match(/^\/api\/admin\/next\/records\/([a-z]+)(?:\/([a-zA-Z0-9_-]+))?$/);
 if(match){const [,kind,recordId]=match;if(!records[kind])fail(404,'Unknown module.');
  if(m==='GET'&&!recordId)return json(res,200,await db.listRecords(kind));
  if(m==='POST'&&!recordId){if((await db.listRecords(kind)).length>=500)fail(409,'Record limit reached. Export or remove older records.');const r=await save(db,kind,await body(req,40000));await audit(db,principal,'Create record',kind);return json(res,201,r);}
  if(m==='PUT'&&recordId){if(!await db.getRecord(kind,recordId))fail(404,'Record not found.');const r=await save(db,kind,await body(req,40000),recordId);await audit(db,principal,'Update record',kind);return json(res,200,r);}
  if(m==='DELETE'&&recordId){await db.deleteRecord(kind,recordId);await audit(db,principal,'Delete record',kind);return json(res,200,{ok:true});}
 }
 fail(404,'Workspace route not found.');
}
