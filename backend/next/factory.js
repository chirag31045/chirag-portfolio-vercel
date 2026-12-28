// Independent portfolios: one immutable slug per record; explicit public snapshot.
// Never copy content, media or credentials from the owner's main portfolio.
import {randomUUID} from 'node:crypto';
import {json,body,HttpError} from '../middleware/http.js';
import {themeIds} from '../seed/themeIds.js';
import {obj,text,email,list,choice} from './validate.js';
const KIND='portfolios';
const fail=(status,message)=>{throw new HttpError(status,message)};
const fv=(v,key,max=250,required=false)=>{try{return text(v[key]??'',max,required)}catch{fail(400,'Check '+key+' (maximum '+max+' characters).')}};
const slugOf=value=>{const s=String(value??'').trim().toLowerCase();if(!/^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/.test(s))fail(400,'Website URL requires a 1–60 character slug using lowercase letters, numbers and hyphens.');return s};
const url=(value,label)=>{const s=text(value??'',1500);if(!s)return '';try{const u=new URL(s);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error();return u.href}catch{fail(400,label+' must be a full HTTP or HTTPS URL.')}};
const hex=(x,label)=>{if(!/^#[a-f0-9]{6}$/i.test(x||''))fail(400,'Choose a valid '+label+' color.');return x};
const names=['about','skills','projects','experience','education','services','certificates','custom','contact'];
const entries=(v,fn,max=24)=>list(v??[],x=>fn(obj(x)),max);
export function validateFactoryContent(raw){
 const v=obj(raw),style=obj(v.design);
 const phone=fv(v,'phone',40);if(phone&&!/^[+0-9 ()-]{5,40}$/.test(phone))fail(400,'Enter a valid public telephone number.');
 const sectionValues=obj(v.sections);
 return {
  name:fv(v,'name',100,true),role:fv(v,'role',120,true),location:fv(v,'location',120),
  brand:fv(v,'brand',60),headline:fv(v,'headline',240),intro:fv(v,'intro',2000),about:fv(v,'about',6000),
  availability:fv(v,'availability',160),email:v.email?email(v.email):'',phone,
  logo:url(v.logo,'Logo'),photo:url(v.photo,'Profile photo'),resume:url(v.resume,'Resume'),
  seoTitle:fv(v,'seoTitle',150),seoDescription:fv(v,'seoDescription',350),
  social:entries(v.social,x=>({label:fv(x,'label',50,true),url:url(x.url,'Social link')}),12),
  skills:entries(v.skills,x=>({name:fv(x,'name',100,true),details:fv(x,'details',300)}),50),
  projects:entries(v.projects,x=>({title:fv(x,'title',120,true),description:fv(x,'description',2500),stack:fv(x,'stack',500),image:url(x.image,'Project image'),live:url(x.live,'Project live link'),repository:url(x.repository,'Repository')})),
  experience:entries(v.experience,x=>({title:fv(x,'title',120,true),organization:fv(x,'organization',150),period:fv(x,'period',100),description:fv(x,'description',2500)})),
  education:entries(v.education,x=>({title:fv(x,'title',150,true),organization:fv(x,'organization',150),period:fv(x,'period',100),description:fv(x,'description',1000)})),
  services:entries(v.services,x=>({title:fv(x,'title',120,true),description:fv(x,'description',1500)})),
  certificates:entries(v.certificates,x=>({title:fv(x,'title',150,true),organization:fv(x,'organization',150),period:fv(x,'period',100),url:url(x.url,'Certificate')})),
  custom:entries(v.custom,x=>({title:fv(x,'title',120,true),description:fv(x,'description',3500),url:url(x.url,'Section link'),label:fv(x,'label',60)}),12),
  sections:Object.fromEntries(names.map(k=>[k,sectionValues[k]!==false])),
  design:{theme:choice(style.theme,themeIds),mode:choice(style.mode,['light','dark']),layout:choice(style.layout,['split','centered','reverse']),primary:hex(style.primary,'primary'),secondary:hex(style.secondary,'secondary'),darkBg:hex(style.darkBg,'dark background'),lightBg:hex(style.lightBg,'light background'),font:choice(style.font,['Inter','System','Serif','Mono','Rounded','Slab','Condensed','Classic','Code','Humanist']),radius:typeof style.radius==='number'&&Number.isInteger(style.radius)&&style.radius>=0&&style.radius<=40?style.radius:16},
 };
}
const get=async(db,slug)=>{const r=await db.getRecord(KIND,slugOf(slug));if(!r)fail(404,'Portfolio not found.');return r};
const privateResult=r=>({slug:r.id,draft:r.draft,published:!!r.live,revision:r.revision,clientId:r.clientId||'',clientCanEdit:r.clientCanEdit===true,updatedAt:r.updatedAt,publishedAt:r.publishedAt||''});
const now=()=>new Date().toISOString();
const parsePath=(url,prefix)=>{const rest=url.pathname.slice(prefix.length);return rest?rest.split('/').filter(Boolean):[]};
async function assignment(db,v){
 const clientId=String(v.clientId||'');
 if(clientId&&(!/^[a-zA-Z0-9_-]{1,96}$/.test(clientId)||!await db.getRecord('clients',clientId)))fail(400,'Select an existing client or leave unassigned.');
 return {clientId,clientCanEdit:!!clientId&&v.clientCanEdit===true};
}
async function update(db,r,v,isClient){
 if(v.revision!==r.revision)fail(409,'This portfolio changed in another session. Refresh before saving.');
 if(isClient&&!r.clientCanEdit)fail(403,'This portfolio is view-only. Ask the owner for editing access.');
 let next={...r,revision:randomUUID(),updatedAt:now()};
 if(!isClient)next={...next,...await assignment(db,v)};
 if(v.action==='save'||v.action==='publish'){
  next.draft=validateFactoryContent(v.draft);
  if(v.action==='publish'){next.live=next.draft;next.publishedAt=now();}
 }else if(v.action==='unpublish'){next.live=null;next.publishedAt='';}
 else fail(400,'Choose save, publish or unpublish.');
 if(!await db.replaceRecordIf(KIND,r.id,r.revision,next))fail(409,'This portfolio changed. Refresh before saving.');
 return next;
}
export async function factoryAdmin(db,req,res,url,principal,audit){
 if(!['owner','admin'].includes(principal.role))fail(403,'Admin permission required.');
 const p=parsePath(url,'/api/admin/next/portfolios'),m=req.method;
 if(!p.length&&m==='GET')return json(res,200,(await db.listRecords(KIND)).map(privateResult));
 if(!p.length&&m==='POST'){
  const v=obj(await body(req,250000)),slug=slugOf(v.slug),draft=validateFactoryContent(v.draft);
  if((await db.listRecords(KIND)).length>=500)fail(409,'The portfolio limit has been reached.');
  const r={id:slug,draft,live:null,...await assignment(db,v),revision:randomUUID(),updatedAt:now(),publishedAt:''};
  if(!await db.createRecord(KIND,slug,r))fail(409,'That portfolio URL is already taken. Choose a different slug.');
  await audit(db,principal,'Create portfolio',slug);return json(res,201,privateResult(r));
 }
 if(p.length===1){
  const r=await get(db,p[0]);
  if(m==='GET')return json(res,200,privateResult(r));
  if(m==='PUT'){const v=obj(await body(req,250000)),next=await update(db,r,v,false);await audit(db,principal,v.action+' portfolio',r.id);return json(res,200,privateResult(next));}
  if(m==='DELETE'){if(!await db.deleteRecord(KIND,r.id))fail(404,'Portfolio not found.');await audit(db,principal,'Delete portfolio',r.id);return json(res,200,{ok:true});}
 }
 fail(404,'Portfolio route not found.');
}
export async function factoryClient(db,req,res,url,principal){
 const p=parsePath(url,'/api/client/portfolios'),m=req.method;
 if(!p.length&&m==='GET')return json(res,200,(await db.listRecords(KIND)).filter(r=>r.clientId===principal.clientId).map(privateResult));
 if(p.length===1){const r=await get(db,p[0]);if(r.clientId!==principal.clientId)fail(404,'Portfolio not found.');
  if(m==='GET')return json(res,200,privateResult(r));
  if(m==='PUT'){const next=await update(db,r,obj(await body(req,250000)),true);return json(res,200,privateResult(next));}
 }
 fail(404,'Portfolio route not found.');
}
export async function factoryPublic(db,req,res,url){
 const p=parsePath(url,'/api/next/portfolios');
 if(req.method!=='GET'||p.length!==1)fail(404,'Portfolio not found.');
 const r=await get(db,p[0]);if(!r.live)fail(404,'This portfolio is not published.');
 return json(res,200,{slug:r.id,content:r.live,publishedAt:r.publishedAt});
}
export async function factoryPublicUrls(db){return (await db.listRecords(KIND)).filter(r=>!!r.live).map(r=>r.id)}
