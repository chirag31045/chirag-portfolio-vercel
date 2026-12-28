import {accountId,passwordValid,verifyTotp,openMfa} from '../next/security.js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { config } from '../config/env.js';
import { HttpError } from './http.js';
const hash=s=>createHash('sha256').update(s).digest('hex');
const cookieName='portfolio_admin';
const duration=8*60*60*1000;
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
const token=(req,name=cookieName)=>req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';
const windowMs=15*60*1000;
function cookie(res,value,maxAge,name=cookieName){res.setHeader('Set-Cookie',`${name}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${config.secure?'; Secure':''}`);}
export function checkOrigin(req){
 if(!['POST','PUT','DELETE'].includes(req.method))return;
 const origin=req.headers.origin;
 if(config.vercel&&!config.origin)throw new HttpError(503,'Set PUBLIC_ORIGIN to the deployed frontend URL in Vercel.');
 const expected=config.origin || `${config.secure?'https':'http'}://${req.headers.host}`;
 if(origin && origin!==expected) throw new HttpError(403,'Request origin not allowed.');
 if(req.headers['sec-fetch-site']==='cross-site')throw new HttpError(403,'Cross-site request rejected.');
}
export async function login(db,req,res,credentials,client=false){
 const now=Date.now(),ip=(config.vercel?req.headers['x-vercel-forwarded-for']:null)||req.socket?.remoteAddress||'unknown';
 const bucket=Math.floor(now/windowMs),key=hash((client?'client:':'admin:')+String(ip)+':'+bucket);
 if(await db.recordLoginAttempt(key,(bucket+1)*windowMs)>8)throw new HttpError(429,'Too many login attempts. Try again in 15 minutes.');
 const email=typeof credentials?.email==='string'?credentials.email.trim().toLowerCase():'';
 const password=typeof credentials?.password==='string'?credentials.password:'';
 let principal;
 if(!client&&config.email&&config.password.length>=12&&equal(email,config.email)&&equal(password,config.password)){
  if(!await verifyTotp(db,process.env.ADMIN_TOTP_SECRET||'',credentials.otp))throw new HttpError(401,'Valid authenticator code required.');
  principal={role:'owner',email:config.email};
 }else{
  const account=await db.getRecord('accounts',accountId(email));
  if(!account||account.disabled||((account.role==='client')!==client)||!passwordValid(password,account.passwordHash))throw new HttpError(401,'Incorrect email or password.');
  if(!await verifyTotp(db,openMfa(account.mfaCipher)||account.totpSecret||'',credentials.otp))throw new HttpError(401,'Valid authenticator code required.');
  principal={role:account.role,email,accountId:account.id,clientId:account.clientId||'',authVersion:account.authVersion};
 }
 await db.clearLoginAttempts(key);
 const name=client?'portfolio_client':cookieName;
 if(token(req,name))await db.deleteSession(hash(token(req,name)));
 const session=randomBytes(32).toString('hex');await db.createSession(hash(session),now+duration,principal);cookie(res,session,duration/1000,name);
 return principal;
}
async function sessionPrincipal(db,req,client=false){
 const t=token(req,client?'portfolio_client':cookieName);
 if(!/^[a-f0-9]{64}$/.test(t))throw new HttpError(401,'Please sign in again.');
 const session=await db.getSession(hash(t));
 if(!session)throw new HttpError(401,'Please sign in again.');
 const principal=session.meta?.role?session.meta:{role:'owner',email:config.email};
 if((principal.role==='client')!==client)throw new HttpError(403,'Permission denied.');
 if(principal.accountId){const account=await db.getRecord('accounts',principal.accountId);if(!account||account.disabled||account.authVersion!==principal.authVersion||account.role!==principal.role||account.clientId!==principal.clientId)throw new HttpError(401,'Account changed. Please sign in again.');}
 return principal;
}
export const requireAdmin=(db,req)=>sessionPrincipal(db,req);
export const requireClient=(db,req)=>sessionPrincipal(db,req,true);
export async function logout(db,req,res,client=false){const name=client?'portfolio_client':cookieName;if(token(req,name))await db.deleteSession(hash(token(req,name)));cookie(res,'',0,name);}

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
