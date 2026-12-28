import {HttpError} from '../middleware/http.js';
import {nextDefaults,records} from './config.js';
const fail=m=>{throw new HttpError(400,m)};
export const obj=v=>{if(!v||typeof v!=='object'||Array.isArray(v))fail('Expected an object.');return v};
export const text=(v,max=1000,required=false)=>{if(typeof v!=='string'||v.length>max||required&&!v.trim())fail('Invalid or missing text.');return v.trim()};
export const choice=(v,opts)=>{if(!opts.includes(v))fail('Invalid option.');return v};
export const number=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('Invalid number.');return v};
export const bool=v=>{if(typeof v!=='boolean')fail('Expected true or false.');return v};
export const list=(v,fn,max=50)=>{if(!Array.isArray(v)||v.length>max)fail('Invalid list.');return v.map(fn)};
export const id=v=>{const x=text(v,96,true);if(!/^[a-zA-Z0-9_-]+$/.test(x))fail('Invalid ID.');return x};
export const email=v=>{const x=text(v,200,true).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))fail('Invalid email.');return x};
export const href=v=>{const x=text(v,1500);if(!x)return '';if(/^#[a-zA-Z0-9_-]+$/.test(x)||/^\/(?:page\/[a-z0-9-]+|client|api\/files\/[a-f0-9-]{36})$/.test(x))return x;try{const u=new URL(x);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)fail('Use a valid HTTP(S) link.');return u.href}catch{fail('Invalid link.')}};
const date=v=>{const x=text(v,32);if(x&&!/^\d{4}-\d{2}-\d{2}(?:T\d\d:\d\d)?$/.test(x))fail('Invalid date.');if(x&&!Number.isFinite(Date.parse(x)))fail('Invalid date.');return x};
const time=v=>{const x=text(v,5);if(x&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(x))fail('Invalid time.');return x};
const unique=(v,k='id')=>{if(new Set(v.map(x=>x[k])).size!==v.length)fail('Duplicate item.');return v};
const links=v=>list(v,x=>({label:text(obj(x).label,40,true),url:href(x.url)}),8);
const schedule=(v,keys)=>({...Object.fromEntries(keys.map(([k,max])=>[k,text(v[k],max)])),enabled:bool(v.enabled),start:date(v.start),end:date(v.end),link:href(v.link)});
export function validateAdvanced(raw){
 const v=obj(raw),d=nextDefaults;
 const pages=unique(list(v.pages,p=>{obj(p);const slug=id(p.slug);if(!/^[a-z0-9-]+$/.test(slug))fail('Use lowercase slug characters.');return {id:id(p.id),slug,title:text(p.title,100,true),description:text(p.description,300),published:bool(p.published),publishAt:date(p.publishAt),blocks:unique(list(p.blocks,b=>({id:id(obj(b).id),type:choice(b.type,['heading','text','image','link','quote']),title:text(b.title,160),body:text(b.body,6000),url:href(b.url)}),25))}},30));
 unique(pages,'slug');
 return {features:Object.fromEntries(Object.keys(d.features).map(k=>[k,bool(v.features[k])])),header:{style:choice(v.header.style,['standard','centered','compact']),showGithub:bool(v.header.showGithub),showHR:bool(v.header.showHR),customLinks:links(v.header.customLinks)},footer:{style:choice(v.footer.style,['standard','centered','minimal']),text:text(v.footer.text,500),links:links(v.footer.links)},banner:schedule(v.banner,[['text',300],['label',40]]),popup:schedule(v.popup,[['title',100],['text',800],['button',40]]),maintenance:{enabled:bool(v.maintenance.enabled),title:text(v.maintenance.title,100),message:text(v.maintenance.message,500)},animation:choice(v.animation,['none','subtle','dynamic']),pages,form:{enabled:bool(v.form.enabled),title:text(v.form.title,100,true),fields:unique(list(v.form.fields,f=>({id:id(obj(f).id),label:text(f.label,60,true),type:choice(f.type,['text','textarea','select','number']),required:bool(f.required),options:list(f.options||[],x=>text(x,100,true),15)}),12))},services:unique(list(v.services,s=>({id:id(obj(s).id),name:text(s.name,100,true),price:number(s.price,0,10000000),description:text(s.description,500)}),30)),testimonials:unique(list(v.testimonials,t=>({id:id(obj(t).id),name:text(t.name,100,true),message:text(t.message,600,true),rating:number(t.rating,1,5)}),30)),caseStudies:unique(list(v.caseStudies,c=>({id:id(obj(c).id),projectId:text(c.projectId,100,true),problem:text(c.problem,2000),solution:text(c.solution,2000),architecture:text(c.architecture,2000),outcome:text(c.outcome,2000)}),50)),availability:text(v.availability,300),currency:'INR'};
}
const scheduledTime=v=>Date.parse(v.length===10?v+'T00:00:00+05:30':v+'+05:30');
export const due=start=>!start||scheduledTime(start)<=Date.now();
export function publicAdvanced(v=nextDefaults){const a=v||nextDefaults;const active=x=>x.enabled&&due(x.start)&&(!x.end||scheduledTime(x.end)>Date.now());return {...a,pages:a.pages.filter(p=>p.published&&due(p.publishAt)),banner:active(a.banner)?a.banner:{...nextDefaults.banner,enabled:false},popup:active(a.popup)?a.popup:{...nextDefaults.popup,enabled:false}}};
export function validateRecord(kind,raw){
 const schema=records[kind];if(!schema)throw new HttpError(404,'Unknown record type.');const v=obj(raw),value={};for(const [k,_,type,options] of schema.fields){let x=v[k];const req=options===true;switch(type){case 'number':value[k]=number(x===''||x===undefined?0:x, k==='rating'?1:0,k==='progress'||k==='tax'?100:k==='rating'?5:100000000);break;case 'select':value[k]=choice(x||options[0],options);break;case 'date':value[k]=date(x||'');if(req&&!value[k])fail('Date is required.');break;case 'time':value[k]=time(x||'');break;case 'url':value[k]=href(x||'');break;case 'email':value[k]=x?email(x):req?email(''):'';break;case 'client':value[k]=x?id(x):'';break;default:value[k]=text(x??'',type==='textarea'?10000:300,req)}}return value;
}
