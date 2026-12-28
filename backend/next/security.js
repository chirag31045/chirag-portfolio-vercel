import {createHash,createHmac,randomBytes,scryptSync,timingSafeEqual,createCipheriv,createDecipheriv} from 'node:crypto';
import {HttpError} from '../middleware/http.js';
export const hash=s=>createHash('sha256').update(String(s)).digest('hex');
export const accountId=email=>hash(email.toLowerCase());
export function passwordHash(password){if(typeof password!=='string'||password.length<12||password.length>128)throw new HttpError(400,'Password must be 12–128 characters.');const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
export function passwordValid(password,stored){if(typeof password!=='string'||password.length>128||typeof stored!=='string')return false;const [salt,digest]=stored.split(':');if(!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{128}$/.test(digest))return false;return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(digest,'hex'));}
function base32(s){const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,value=0,out=[];for(const ch of s.toUpperCase().replace(/\s|=/g,'')){const n=alphabet.indexOf(ch);if(n<0)return null;value=(value<<5)|n;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}return Buffer.from(out);}
export function totpAt(secret,step){const key=base32(secret);if(!key||key.length<16)return null;const n=Buffer.alloc(8);n.writeBigUInt64BE(BigInt(step));const h=createHmac('sha1',key).update(n).digest();const offset=h[h.length-1]&15;return String((h.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');}
export async function verifyTotp(db,secret,code){
 if(!secret)return true;if(!/^\d{6}$/.test(String(code||'')))return false;
 const step=Math.floor(Date.now()/30000);
 for(const s of [step,step-1,step+1]){const expected=totpAt(secret,s);if(expected&&timingSafeEqual(Buffer.from(expected),Buffer.from(String(code)))){return (await db.recordLoginAttempt(hash('totp:'+secret+':'+s),(s+2)*30000))===1;}}
 return false;
}
export const makeTotpSecret=()=>{const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';return Array.from(randomBytes(32),x=>alphabet[x&31]).join('')};

function mfaKey(){const raw=process.env.ACCOUNT_MFA_KEY||'';const key=Buffer.from(raw,'base64');if(key.length!==32)throw new HttpError(503,'Configure ACCOUNT_MFA_KEY (32-byte base64) before enabling account authenticators.');return key;}
export function sealMfa(secret){if(!secret)return '';const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',mfaKey(),iv);const enc=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),enc]).toString('base64');}
export function openMfa(ciphertext){if(!ciphertext)return '';const key=mfaKey();try{const data=Buffer.from(ciphertext,'base64'),decipher=createDecipheriv('aes-256-gcm',key,data.subarray(0,12));decipher.setAuthTag(data.subarray(12,28));return Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]).toString('utf8');}catch{throw new HttpError(503,'Account authenticator cannot be unlocked. Contact the owner.');}}
