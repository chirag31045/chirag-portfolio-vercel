import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { config } from '../config/env.js';
import { HttpError } from './http.js';
const hash=s=>createHash('sha256').update(s).digest('hex');
const cookieName='portfolio_admin';
const duration=8*60*60*1000;
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
const token=req=>req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
const windowMs=15*60*1000;
function cookie(res,value,maxAge){res.setHeader('Set-Cookie',`${cookieName}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${config.secure?'; Secure':''}`);}
export function checkOrigin(req){
 if(!['POST','PUT','DELETE'].includes(req.method))return;
 const origin=req.headers.origin;
 if(config.vercel&&!config.origin)throw new HttpError(503,'Set PUBLIC_ORIGIN to the deployed frontend URL in Vercel.');
 const expected=config.origin || `${config.secure?'https':'http'}://${req.headers.host}`;
 if(origin && origin!==expected) throw new HttpError(403,'Request origin not allowed.');
 if(req.headers['sec-fetch-site']==='cross-site')throw new HttpError(403,'Cross-site request rejected.');
}
export async function login(db,req,res,credentials){
 if(!config.email||config.password.length<12)throw new HttpError(503,'Admin is not configured. Set ADMIN_EMAIL and a password of at least 12 characters in backend/.env.');
 const now=Date.now();
 // Only trust the provider's forwarding header when actually on Vercel.
 const ip=(config.vercel?req.headers['x-vercel-forwarded-for']:null)||req.socket?.remoteAddress||'unknown';
 const bucket=Math.floor(now/windowMs), key=hash(String(ip)+':'+bucket);
 if(await db.recordLoginAttempt(key,(bucket+1)*windowMs)>8)throw new HttpError(429,'Too many login attempts. Try again in 15 minutes.');
 const email=typeof credentials?.email==='string'?credentials.email.trim().toLowerCase():'';
 const password=typeof credentials?.password==='string'?credentials.password:'';
 if(!equal(email,config.email)||!equal(password,config.password)){throw new HttpError(401,'Incorrect email or password.');}
 await db.clearLoginAttempts(key);
 if(token(req))await db.deleteSession(hash(token(req)));
 const session=randomBytes(32).toString('hex');
 await db.createSession(hash(session),now+duration);cookie(res,session,duration/1000);
}
export async function requireAdmin(db,req){
 const t=token(req);
 if(!/^[a-f0-9]{64}$/.test(t)||!await db.sessionValid(hash(t)))throw new HttpError(401,'Please sign in again.');
}
export async function logout(db,req,res){if(token(req))await db.deleteSession(hash(token(req)));cookie(res,'',0);}

// Vault re-authentication uses the same configured admin password, but a
// separate rate-limit bucket and a short-lived token bound to this session.
export const adminSessionBinding=req=>hash(token(req));
export async function verifyVaultPassword(db,req,password){
 const now=Date.now(),bucket=Math.floor(now/windowMs);
 const ip=(config.vercel?req.headers['x-vercel-forwarded-for']:null)||req.socket?.remoteAddress||'unknown';
 const key=hash('vault:'+String(ip)+':'+bucket);
 if(await db.recordLoginAttempt(key,(bucket+1)*windowMs)>8)throw new HttpError(429,'Too many unlock attempts. Try again later.');
 if(typeof password!=='string'||!config.password||!equal(password,config.password))throw new HttpError(403,'Incorrect admin password.');
 await db.clearLoginAttempts(key);
}
