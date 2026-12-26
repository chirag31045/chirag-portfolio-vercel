import { randomBytes,createCipheriv,createDecipheriv,createHash } from 'node:crypto';
import { config } from '../config/env.js';
import { HttpError,readBytes,json,body } from '../middleware/http.js';
import { adminSessionBinding,verifyVaultPassword } from '../middleware/auth.js';
import { FILE_LIMIT,signature,isDocument,extension,sendFile } from './files.js';

const SLOTS=['aadhaar-front','aadhaar-back','pan-front','pan-back'];
const cookieName='portfolio_vault';
const ttl=10*60*1000;
const rawKey=()=>/^[a-fA-F0-9]{64}$/.test(config.identityKey)?Buffer.from(config.identityKey,'hex'):null;
const getCookie=req=>req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
const vaultSessionKey=(req,token)=>'vault:'+createHash('sha256').update(adminSessionBinding(req)+':'+token).digest('hex');
async function isUnlocked(db,req){
 const token=getCookie(req);
 return !!rawKey()&&/^[a-f0-9]{64}$/.test(token)&&await db.sessionValid(vaultSessionKey(req,token));
}
async function revokeVaultSession(db,req){
 const token=getCookie(req);
 if(/^[a-f0-9]{64}$/.test(token))await db.deleteSession(vaultSessionKey(req,token));
}
function setVaultCookie(res,value,maxAge){
 res.setHeader('Set-Cookie',cookieName+'='+value+'; Path=/api/admin/identity; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(config.secure?'; Secure':''));
}
async function requireUnlocked(db,req){
 if(!rawKey())throw new HttpError(503,'Set IDENTITY_ENCRYPTION_KEY on the backend before using the vault.');
 if(!await isUnlocked(db,req))throw new HttpError(423,'Identity vault is locked. Unlock it with your admin password.');
}
const validSlot=slot=>{if(!SLOTS.includes(slot))throw new HttpError(404,'Identity slot not found.');};
export async function identityStatus(db,req,res){
 const configured=!!rawKey(),unlocked=configured&&await isUnlocked(db,req);
 return json(res,200,{configured,unlocked,documents:unlocked?await db.listIdentities():[]});
}
export async function unlockIdentity(db,req,res){
 const key=rawKey();if(!key)throw new HttpError(503,'Set a valid IDENTITY_ENCRYPTION_KEY in backend environment variables.');
 const data=await body(req,10000);await verifyVaultPassword(db,req,data?.password);
 await revokeVaultSession(db,req);
 const token=randomBytes(32).toString('hex');
 await db.createSession(vaultSessionKey(req,token),Date.now()+ttl);
 setVaultCookie(res,token,ttl/1000);
 return json(res,200,{configured:true,unlocked:true,documents:await db.listIdentities()});
}
export async function lockIdentity(db,req,res){await revokeVaultSession(db,req);setVaultCookie(res,'',0);return json(res,200,{ok:true});}
const aad=(slot,mime)=>Buffer.from('portfolio-identity-v1:'+slot+':'+mime);
export async function uploadIdentity(db,req,res,slot){
 validSlot(slot);await requireUnlocked(db,req);
 const bytes=await readBytes(req,FILE_LIMIT),mime=signature(bytes);
 if(!isDocument(mime))throw new HttpError(400,'Choose a PDF or supported image.');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',rawKey(),iv);
 cipher.setAAD(aad(slot,mime));
 const ciphertext=Buffer.concat([cipher.update(bytes),cipher.final()]);
 const record={slot,mime,size:bytes.length,updatedAt:new Date().toISOString(),version:1,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};
 await db.saveIdentity(record);
 return json(res,201,{slot,mime,size:record.size,updatedAt:record.updatedAt});
}
export async function downloadIdentity(db,req,res,slot,params){
 validSlot(slot);await requireUnlocked(db,req);
 const record=await db.getIdentity(slot);
 if(!record)throw new HttpError(404,'Identity document not found.');
 let bytes;
 try{
  const decipher=createDecipheriv('aes-256-gcm',rawKey(),Buffer.from(record.iv,'base64'));
  decipher.setAAD(aad(slot,record.mime));decipher.setAuthTag(Buffer.from(record.tag,'base64'));
  bytes=Buffer.concat([decipher.update(Buffer.from(record.ciphertext,'base64')),decipher.final()]);
 }catch{throw new HttpError(409,'Unable to decrypt this document. Check the original identity encryption key.');}
 return sendFile(res,{name:slot+'.'+extension(record.mime),mime:record.mime,bytes},params,{privateFile:true});
}
export async function deleteIdentity(db,req,res,slot){
 validSlot(slot);await requireUnlocked(db,req);
 if(!await db.deleteIdentity(slot))throw new HttpError(404,'Identity document not found.');
 return json(res,200,{ok:true});
}
