import { mkdirSync,readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from './env.js';
import { content as defaults } from '../seed/defaults.js';

async function ensureSeedAsset(store,path,name){
 const id=path.split('/').pop();
 if(!await store.getAsset(id)){
  const bytes=readFileSync(new URL('../seed/'+name,import.meta.url));
  try{await store.saveAsset({id,name,mime:'application/pdf',bytes,scope:'public'});}catch(e){if(e.code!==11000)throw e;}
 }
}
async function seedDocuments(store){
 const content=await store.getContent();
 if(content.resume?.file===defaults.resume.file)await ensureSeedAsset(store,defaults.resume.file,defaults.resume.name);
 const legacy='/Chirag_Kumawat_Full_Stack_Java_Certificate.pdf';
 const certificate=content.certificate;
 if(certificate?.file===defaults.certificate.file||certificate?.file===legacy){
  await ensureSeedAsset(store,defaults.certificate.file,'Chirag_Kumawat_Full_Stack_Java_Certificate.pdf');
  if(certificate.file===legacy){
   // Migrate a previous version's static certificate without resetting edited data.
   const current=(await store.getContent()).certificate;
   if(current?.file===legacy)await store.setSection('certificate',{...current,file:defaults.certificate.file,mime:'application/pdf'});
  }
 }
 return store;
}
export async function connectDatabase() {
 if(config.vercel&&config.provider!=='mongodb')throw new Error('Vercel requires MongoDB storage.');
 if(config.provider === 'mongodb') {
   if(!config.mongodbUri) throw new Error('Set MONGODB_URI in backend/.env');
   const { MongoClient, Binary } = await import('mongodb');
   const client = new MongoClient(config.mongodbUri, {serverSelectionTimeoutMS:10000,maxPoolSize:5});
   await client.connect();
   const db = client.db(config.mongodbDb);
   const sections = db.collection('sections'), assets = db.collection('assets'), sessions = db.collection('sessions'), attempts=db.collection('loginAttempts'), vault=db.collection('identityVault');
   await Promise.all(Object.entries(defaults).map(async ([key,value])=>{try{await sections.updateOne({_id:key},{$setOnInsert:{value}},{upsert:true});}catch(e){if(e.code!==11000)throw e;}}));
   await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
   await attempts.createIndex({expiresAt:1},{expireAfterSeconds:0});
   return seedDocuments({
     async getContent(){return Object.fromEntries((await sections.find().toArray()).map(({_id,value})=>[_id,value]));},
     async setSection(key,value){await sections.updateOne({_id:key},{$set:{value}},{upsert:true});},
     async saveAsset(asset){await assets.insertOne({...asset,_id:asset.id,bytes:new Binary(asset.bytes)});},
     async getAsset(id){const a=await assets.findOne({_id:id});return a?{...a,bytes:Buffer.from(a.bytes.value())}:null;},
     async listAssets(){return (await assets.find({},{projection:{id:1,name:1,mime:1,scope:1}}).toArray()).map(({id,name,mime,scope})=>({id,name,mime,scope:scope||'public'}));},
     async listIdentities(){return (await vault.find({},{projection:{_id:0,slot:1,mime:1,size:1,updatedAt:1}}).toArray());},
     async getIdentity(slot){return vault.findOne({_id:slot});},
     async saveIdentity(record){await vault.replaceOne({_id:record.slot},{...record,_id:record.slot},{upsert:true});},
     async deleteIdentity(slot){return (await vault.deleteOne({_id:slot})).deletedCount>0;},
     async deleteAsset(id){return (await assets.deleteOne({_id:id})).deletedCount>0;},
     async recordLoginAttempt(key,expires){
       const update={$inc:{count:1},$setOnInsert:{expiresAt:new Date(expires)}};
       let record;
       try{record=await attempts.findOneAndUpdate({_id:key},update,{upsert:true,returnDocument:'after'});}
       catch(e){if(e.code!==11000)throw e;record=await attempts.findOneAndUpdate({_id:key},update,{returnDocument:'after'});}
       return record.count;
     },
     async clearLoginAttempts(key){await attempts.deleteOne({_id:key});},
     async createSession(hash,expires){await sessions.insertOne({_id:hash,expiresAt:new Date(expires)});},
     async sessionValid(hash){return !!await sessions.findOne({_id:hash,expiresAt:{$gt:new Date()}});},
     async deleteSession(hash){await sessions.deleteOne({_id:hash});},
     close:()=>client.close()
   });
 }
 if(config.provider !== 'sqlite') throw new Error('DB_PROVIDER must be sqlite or mongodb');
 const { DatabaseSync } = await import('node:sqlite');
 if(config.sqlitePath !== ':memory:') mkdirSync(dirname(config.sqlitePath),{recursive:true});
 const db=new DatabaseSync(config.sqlitePath);
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS sections (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL, bytes BLOB NOT NULL); CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS identity_vault (slot TEXT PRIMARY KEY, mime TEXT NOT NULL, size INTEGER NOT NULL, updatedAt TEXT NOT NULL, payload TEXT NOT NULL)');
 if(!db.prepare('PRAGMA table_info(assets)').all().some(c=>c.name==='scope'))db.exec("ALTER TABLE assets ADD COLUMN scope TEXT NOT NULL DEFAULT 'public'");
 const seed=db.prepare('INSERT OR IGNORE INTO sections VALUES (?,?)');
 for(const [key,value] of Object.entries(defaults)) seed.run(key,JSON.stringify(value));
 return seedDocuments({
   async getContent(){return Object.fromEntries(db.prepare('SELECT key,value FROM sections').all().map(({key,value})=>[key,JSON.parse(value)]));},
   async setSection(key,value){db.prepare('INSERT INTO sections VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));},
   async saveAsset(a){db.prepare('INSERT INTO assets (id,name,mime,bytes,scope) VALUES (?,?,?,?,?)').run(a.id,a.name,a.mime,a.bytes,a.scope||'public');},
   async getAsset(id){const a=db.prepare('SELECT * FROM assets WHERE id=?').get(id); return a?{...a,bytes:Buffer.from(a.bytes)}:null;},
   async listAssets(){return db.prepare('SELECT id,name,mime,scope FROM assets').all();},
   async listIdentities(){return db.prepare('SELECT slot,mime,size,updatedAt FROM identity_vault').all();},
   async getIdentity(slot){const r=db.prepare('SELECT * FROM identity_vault WHERE slot=?').get(slot);return r?{slot:r.slot,mime:r.mime,size:r.size,updatedAt:r.updatedAt,...JSON.parse(r.payload)}:null;},
   async saveIdentity(r){const {slot,mime,size,updatedAt,...payload}=r;db.prepare('INSERT INTO identity_vault VALUES (?,?,?,?,?) ON CONFLICT(slot) DO UPDATE SET mime=excluded.mime,size=excluded.size,updatedAt=excluded.updatedAt,payload=excluded.payload').run(slot,mime,size,updatedAt,JSON.stringify(payload));},
   async deleteIdentity(slot){return db.prepare('DELETE FROM identity_vault WHERE slot=?').run(slot).changes>0;},
   async deleteAsset(id){return db.prepare('DELETE FROM assets WHERE id=?').run(id).changes>0;},
   async recordLoginAttempt(key,expires){
     db.prepare('DELETE FROM login_attempts WHERE expires<=?').run(Date.now());
     return db.prepare('INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').get(key,expires).count;
   },
   async clearLoginAttempts(key){db.prepare('DELETE FROM login_attempts WHERE key=?').run(key);},
   async createSession(hash,expires){db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES (?,?)').run(hash,expires);},
   async sessionValid(hash){return !!db.prepare('SELECT hash FROM sessions WHERE hash=? AND expires>?').get(hash,Date.now());},
   async deleteSession(hash){db.prepare('DELETE FROM sessions WHERE hash=?').run(hash);},
   close:()=>db.close()
 });
}
