import { json,body,HttpError } from '../middleware/http.js';
import { validateSection } from '../models/portfolio.js';
import { isDocument } from './files.js';
export async function publicContent(db,res){
 const data=await db.getContent();
 const education=data.education.map((e,i)=>({id:e.id||"legacy-education-"+i,year:e.year,degree:e.degree,school:e.school,badge:e.badge,logo:e.logo,documents:(e.documents||[]).filter(d=>d.published===true).map(d=>({id:d.id,title:d.title,kind:d.kind,file:d.file,mime:d.mime,published:true}))}));
 const {profile,skills,hero,about,experience,contact,resume,certificate}=data;
 return json(res,200,{profile,skills,hero,about,experience,contact,resume,certificate,education,projects:data.projects.filter(p=>p.published!==false),templates:data.templates.filter(p=>p.published!==false)});
}
export async function adminContent(db,res){
 const data=await db.getContent();
 data.education=data.education.map((e,i)=>({...e,id:e.id||'legacy-education-'+i,documents:e.documents||[]}));
 return json(res,200,data);
}
async function verifyFile(db,url,type,scope='public'){
 if(!url||!/^\/api\/(files|education-files)\//.test(url))return null;
 const asset=await db.getAsset(url.split('/').pop());
 const valid=asset&&(asset.scope||'public')===scope&&(type==='image'?asset.mime.startsWith('image/'):type==='document'?isDocument(asset.mime):asset.mime===type);
 if(!valid)throw new HttpError(400,'Selected file is missing or is not the correct file type.');
 return asset;
}
export async function saveSection(db,req,res,key){
 const data=validateSection(key,await body(req));
 if(key==='projects'||key==='templates'){
  for(const item of data){for(const image of item.images)await verifyFile(db,image,'image');if(key==='templates')await verifyFile(db,item.file,'application/zip');}
 }
 if(key==='education')for(const e of data){
  await verifyFile(db,e.logo,'image');
  for(const d of e.documents){
   const file=await verifyFile(db,d.file,'document','education');
   d.mime=file.mime;
  }
 }
 if(key==='resume'&&data)await verifyFile(db,data.file,'application/pdf');
 if(key==='certificate'){
  const file=await verifyFile(db,data.file,'document');
  data.mime=file?.mime||(data.file?'application/pdf':'');
 }
 await db.setSection(key,data);
 return json(res,200,{key,value:data});
}
