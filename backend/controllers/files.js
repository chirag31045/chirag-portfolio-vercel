import { randomUUID } from 'node:crypto';
import { HttpError,readBytes,json } from '../middleware/http.js';
export const FILE_LIMIT=4*1024*1024;
export function signature(b){
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if(b.subarray(0,6).toString()==='GIF87a'||b.subarray(0,6).toString()==='GIF89a')return 'image/gif';
 if(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP')return 'image/webp';
 if(b.subarray(0,5).toString()==='%PDF-'&&b.subarray(-1024).includes(Buffer.from('%%EOF')))return 'application/pdf';
 if(b[0]===80&&b[1]===75&&((b[2]===3&&b[3]===4)||(b[2]===5&&b[3]===6)))return 'application/zip';
 return '';
}
export const extension=mime=>({'image/png':'png','image/jpeg':'jpg','image/gif':'gif','image/webp':'webp','application/pdf':'pdf','application/zip':'zip'})[mime]||'bin';
const images=['image/png','image/jpeg','image/gif','image/webp'];
export const isDocument=mime=>mime==='application/pdf'||images.includes(mime);
export async function upload(db,req,res,params){
 const kind=params.get('kind'), bytes=await readBytes(req,FILE_LIMIT), mime=signature(bytes);
 const allowed={image:images,pdf:['application/pdf'],document:[...images,'application/pdf'],zip:['application/zip']};
 if(!allowed[kind]?.includes(mime))throw new HttpError(400,'Invalid file. Choose an allowed image, PDF or ZIP.');
 const name=(params.get('name')||'file').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,150);
 const id=randomUUID();
 await db.saveAsset({id,name,mime,bytes,scope:'public'});
 json(res,201,{url:'/api/files/'+id,name,mime});
}
// Education files are separate from general media. They begin private and
// become accessible publicly only when a saved document is explicitly published.
export async function uploadEducation(db,req,res){
 const bytes=await readBytes(req,FILE_LIMIT),mime=signature(bytes);
 if(!isDocument(mime))throw new HttpError(400,'Choose a PDF, JPG, PNG, WEBP or GIF document.');
 const id=randomUUID(),name='education-document.'+extension(mime);
 await db.saveAsset({id,name,mime,bytes,scope:'education'});
 json(res,201,{url:'/api/education-files/'+id,name,mime});
}
export function sendFile(res,file,params,{privateFile=false,revocable=false}={}){
 const preview=params.get('preview')==='1',download=params.get('download')==='1';
 const inline=!download&&(file.mime.startsWith('image/')||(preview&&file.mime==='application/pdf'));
 const headers={'Content-Type':file.mime,'Content-Length':file.bytes.length,'Content-Disposition':(inline?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(file.name),'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
 if(inline){headers['X-Frame-Options']='SAMEORIGIN';headers['Content-Security-Policy']="frame-ancestors 'self'";}
 if(privateFile||revocable){
  headers['Cache-Control']=privateFile?'private, no-store, max-age=0':'no-store, max-age=0';
  headers['CDN-Cache-Control']='no-store';headers['Vercel-CDN-Cache-Control']='no-store';headers['Pragma']='no-cache';
  if(privateFile)headers['Vary']='Cookie';
 }else headers['Cache-Control']='public, max-age=300';
 res.writeHead(200,headers);res.end(file.bytes);
}
export async function download(db,req,res,id,params){
 const file=await db.getAsset(id);
 if(!file||(file.scope||'public')!=='public')throw new HttpError(404,'File not found.');
 return sendFile(res,file,params);
}
export async function educationDownload(db,res,id,params,admin=false){
 const file=await db.getAsset(id);
 if(!file||file.scope!=='education')throw new HttpError(404,'Document not found.');
 if(!admin){
  const {education}=await db.getContent();
  if(!education.some(e=>(e.documents||[]).some(d=>d.published===true&&d.file==='/api/education-files/'+id)))throw new HttpError(404,'Document not found.');
 }
 return sendFile(res,file,params,{privateFile:admin,revocable:true});
}
function collectReferences(content){
 const refs=new Set();
 function visit(value){
  if(typeof value==='string'){let path=value;try{path=new URL(value).pathname}catch{}const match=path.match(/^\/api\/(?:files|education-files)\/([a-f0-9-]{36})(?:\?|$)/);if(match)refs.add(match[1]);}
  else if(value&&typeof value==='object')Object.values(value).forEach(visit);
 }
 visit(content);return refs;
}
export async function mediaList(db,res){
 const refs=collectReferences([await db.getContent(),...(await db.listRecords('portfolios')).flatMap(r=>[r.draft,r.live])]);
 json(res,200,(await db.listAssets()).map(a=>({...a,url:(a.scope==='education'?'/api/admin/education-files/':'/api/files/')+a.id,inUse:refs.has(a.id)})));
}
export async function mediaDelete(db,res,id){
 if(collectReferences([await db.getContent(),...(await db.listRecords('portfolios')).flatMap(r=>[r.draft,r.live])]).has(id))throw new HttpError(409,'This file is still used by a saved portfolio section. Remove the reference and save it first.');
 if(!await db.deleteAsset(id))throw new HttpError(404,'File not found.');
 json(res,200,{ok:true});
}
