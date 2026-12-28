import {validateAdvanced} from '../next/validate.js';
import {validateStudio} from './studio.js';
import { HttpError } from '../middleware/http.js';
const fail=message=>{throw new HttpError(400,message);};
const obj=v=>{if(!v||typeof v!=='object'||Array.isArray(v))fail('Expected an object.');return v;};
const str=(v,max=5000)=>{if(typeof v!=='string'||v.length>max)fail('Invalid text or text is too long.');return v.trim();};
const required=(v,max=200)=>{const t=str(v,max);if(!t)fail('Required text cannot be empty.');return t;};
const list=(v,fn,max=100)=>{if(!Array.isArray(v)||v.length>max)fail('Invalid list or too many items.');return v.map(fn);};
const url=v=>{v=str(v||'',2000);if(v&&!/^https?:\/\//i.test(v))fail('Use an https:// or http:// link.');return v;};
const image=v=>{v=str(v||'',200000);if(v&&!/^\/api\/files\/[a-f0-9-]{36}$/.test(v)&&!/^https?:\/\//i.test(v)&&!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v))fail('Invalid image.');return v;};
const asset=(v,legacy='')=>{v=str(v||'',2000);if(v&&v!==legacy&&!/^\/api\/files\/[a-f0-9-]{36}$/.test(v))fail('Upload a file to select it.');return v;};
const eduFile=v=>{v=str(v||'',2000);if(!/^\/api\/education-files\/[a-f0-9-]{36}$/.test(v))fail('Upload an education document first.');return v;};
const strings=(v,max=50)=>list(v,x=>required(x,200),max);
const fields=(v,keys)=>Object.fromEntries(keys.map(k=>[k,str(obj(v)[k])]));
function item(p,template){
 obj(p);
 const publishAt=str(p.publishAt||'',10);if(publishAt&&!/^\d{4}-\d{2}-\d{2}$/.test(publishAt))fail('Use a publication date.');
 const data={publishAt,id:required(p.id,100),title:required(p.title),type:str(p.type||'',200),description:str(p.description||''),tags:strings(p.tags||[]),images:list(p.images||[],image,12),github:url(p.github),liveUrl:url(p.liveUrl),live:p.live===true,published:p.published!==false};
 if(template){data.file=asset(p.file);data.downloadUrl=url(p.downloadUrl);data.price=str(p.price||'',80);data.purchaseUrl=url(p.purchaseUrl);}
 return data;
}
export function validateSection(key,v){
 switch(key){
 case 'advanced':return validateAdvanced(v);
 case 'appearance':case 'ai':case 'seo':case 'extras':return validateStudio(key,v);
 case 'projects':case 'templates':{const result=list(v,x=>item(x,key==='templates'));if(new Set(result.map(x=>x.id)).size!==result.length)fail('Item IDs must be unique.');return result;}
 case 'profile':{const a=fields(v,['name','role','location','phone','email']);a.name=required(a.name);a.role=required(a.role);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email))fail('Invalid email address.');return {...a,github:url(v.github),linkedin:url(v.linkedin)};}
 case 'skills':return Object.fromEntries(['frontend','backend','databases','frameworks','programming','tools'].map(k=>[k,strings(obj(v)[k])]));
 case 'education':{const result=list(v,x=>({...fields(x,['year','degree','school','badge']),id:x.id?required(x.id,100):'',logo:image(x.logo),documents:list(x.documents||[],d=>({id:required(d.id,100),title:required(d.title,200),kind:['degree','marksheet','other'].includes(d.kind)?d.kind:'other',file:eduFile(d.file),published:d.published===true}),20)}),30).map((e,i)=>({...e,id:e.id||'legacy-education-'+i}));if(new Set(result.map(e=>e.id)).size!==result.length)fail('Education record IDs must be unique.');for(const e of result)if(new Set(e.documents.map(d=>d.id)).size!==e.documents.length)fail('Document IDs must be unique.');return result;}
 case 'resume':return v===null?null:{file:required(asset(obj(v).file),2000),name:required(v.name,200)};
 case 'certificate':return {...fields(v,['title','description']),file:asset(v.file)};
 case 'hero':return fields(v,['availability','kicker','title','emphasis','ending','copy','months','graduate','graduateYear']);
 case 'about':return {...fields(v,['statement','first','second','frontend','backend','database']),pills:strings(v.pills,20)};
 case 'experience':return fields(v,['title','description','stack']);
 case 'contact':return fields(v,['title','emphasis','description']);
 default:throw new HttpError(404,'Unknown content section.');
 }
}
