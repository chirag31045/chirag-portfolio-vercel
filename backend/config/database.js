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
   const sections = db.collection('sections'), assets = db.collection('assets'), sessions = db.collection('sessions'), attempts=db.collection('loginAttempts'), vault=db.collection('identityVault'), analytics=db.collection('studioAnalytics'), history=db.collection('studioHistory'), inbox=db.collection('studioInbox'), chats=db.collection('studioChats'),records=db.collection('nextRecords');
   await Promise.all(Object.entries(defaults).map(async ([key,value])=>{try{await sections.updateOne({_id:key},{$setOnInsert:{value}},{upsert:true});}catch(e){if(e.code!==11000)throw e;}}));
   await records.createIndex({kind:1,updatedAt:-1});
   await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
   await attempts.createIndex({expiresAt:1},{expireAfterSeconds:0});
   await chats.createIndex({expiresAt:1},{expireAfterSeconds:0});
   return seedDocuments({
     async listRecords(kind){return (await records.find({kind},{projection:{_id:0}}).sort({updatedAt:-1}).limit(500).toArray());},
     async getRecord(kind,id){const r=await records.findOne({_id:kind+':'+id},{projection:{_id:0}});return r;},
     async createRecord(kind,id,value){try{await records.insertOne({...value,kind,id,_id:kind+':'+id});return true}catch(e){if(e.code===11000)return false;throw e;}},
     async replaceRecordIf(kind,id,revision,value){return (await records.replaceOne({_id:kind+':'+id,revision},{...value,kind,id,_id:kind+':'+id})).matchedCount===1;},
     async putRecord(kind,id,value){await records.replaceOne({_id:kind+':'+id},{...value,kind,id,_id:kind+':'+id},{upsert:true});},
     async deleteRecord(kind,id){return (await records.deleteOne({_id:kind+':'+id})).deletedCount>0;},
     async getSession(hash){return await sessions.findOne({_id:hash,expiresAt:{$gt:new Date()}},{projection:{_id:0}});},
     async getContent(){return Object.fromEntries((await sections.find().toArray()).map(({_id,value})=>[_id,value]));},
     async trackEvent(day,event){await analytics.updateOne({_id:day},{$inc:{[event]:1}},{upsert:true});},
     async addInquiry(value){await inbox.insertOne({...value,_id:value.id});},
     async listInquiries(){return (await inbox.find({},{projection:{_id:0}}).sort({at:-1}).limit(200).toArray());},
     async deleteInquiry(id){await inbox.deleteOne({_id:id});},
     async addChat(value){await chats.insertOne({...value,expiresAt:new Date(Date.now()+14*86400000)});},
     async listChats(){return await chats.find({expiresAt:{$gt:new Date()}},{projection:{_id:0,expiresAt:0}}).sort({at:-1}).limit(100).toArray();},
     async clearChats(){await chats.deleteMany({});},
     async getAnalytics(){return (await analytics.find().sort({_id:-1}).limit(30).toArray()).map(({_id,...counts})=>({day:_id,...counts}));},
     async addHistory(key,value){await history.insertOne({key,value,at:new Date()}); const old=await history.find({key},{projection:{_id:1}}).sort({at:-1,_id:-1}).skip(10).toArray(); if(old.length)await history.deleteMany({_id:{$in:old.map(x=>x._id)}});},
     async getHistory(){return (await history.find().sort({at:-1,_id:-1}).limit(40).toArray()).map(({key,value,at})=>({key,value,at}));},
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
     async createSession(hash,expires,meta={}){await sessions.insertOne({_id:hash,expiresAt:new Date(expires),meta});},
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
 db.exec('CREATE TABLE IF NOT EXISTS studio_analytics (day TEXT, event TEXT, count INTEGER NOT NULL, PRIMARY KEY(day,event)); CREATE TABLE IF NOT EXISTS studio_history (id INTEGER PRIMARY KEY, key TEXT, value TEXT, at TEXT); CREATE TABLE IF NOT EXISTS studio_inbox (id TEXT PRIMARY KEY, at TEXT, value TEXT); CREATE TABLE IF NOT EXISTS studio_chats (id INTEGER PRIMARY KEY, at TEXT, value TEXT)');
 db.exec('CREATE TABLE IF NOT EXISTS next_records (kind TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, updatedAt TEXT NOT NULL, PRIMARY KEY(kind,id)); CREATE INDEX IF NOT EXISTS next_records_kind ON next_records(kind,updatedAt)');
 if(!db.prepare('PRAGMA table_info(sessions)').all().some(c=>c.name==='meta'))db.exec("ALTER TABLE sessions ADD COLUMN meta TEXT NOT NULL DEFAULT '{}'");
 const seed=db.prepare('INSERT OR IGNORE INTO sections VALUES (?,?)');
 for(const [key,value] of Object.entries(defaults)) seed.run(key,JSON.stringify(value));
 return seedDocuments({
   async listRecords(kind){return db.prepare('SELECT value FROM next_records WHERE kind=? ORDER BY updatedAt DESC LIMIT 500').all(kind).map(r=>JSON.parse(r.value));},
   async getRecord(kind,id){const r=db.prepare('SELECT value FROM next_records WHERE kind=? AND id=?').get(kind,id);return r?JSON.parse(r.value):null;},
   async createRecord(kind,id,value){return db.prepare('INSERT OR IGNORE INTO next_records VALUES (?,?,?,?)').run(kind,id,JSON.stringify({...value,kind,id}),value.updatedAt||new Date().toISOString()).changes===1;},
   async replaceRecordIf(kind,id,revision,value){return db.prepare("UPDATE next_records SET value=?,updatedAt=? WHERE kind=? AND id=? AND json_extract(value,'$.revision')=?").run(JSON.stringify({...value,kind,id}),value.updatedAt||new Date().toISOString(),kind,id,revision).changes===1;},
   async putRecord(kind,id,value){db.prepare('INSERT INTO next_records VALUES (?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET value=excluded.value,updatedAt=excluded.updatedAt').run(kind,id,JSON.stringify({...value,kind,id}),value.updatedAt||new Date().toISOString());},
   async deleteRecord(kind,id){return db.prepare('DELETE FROM next_records WHERE kind=? AND id=?').run(kind,id).changes>0;},
   async getSession(hash){const r=db.prepare('SELECT meta FROM sessions WHERE hash=? AND expires>?').get(hash,Date.now());return r?{meta:JSON.parse(r.meta)}:null;},
   async getContent(){return Object.fromEntries(db.prepare('SELECT key,value FROM sections').all().map(({key,value})=>[key,JSON.parse(value)]));},
   async trackEvent(day,event){db.prepare('INSERT INTO studio_analytics VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET count=count+1').run(day,event);},
   async addInquiry(value){db.prepare('INSERT INTO studio_inbox VALUES(?,?,?)').run(value.id,value.at,JSON.stringify(value));},
   async listInquiries(){return db.prepare('SELECT value FROM studio_inbox ORDER BY at DESC LIMIT 200').all().map(x=>JSON.parse(x.value));},
   async deleteInquiry(id){db.prepare('DELETE FROM studio_inbox WHERE id=?').run(id);},
   async addChat(value){db.prepare('INSERT INTO studio_chats(at,value) VALUES(?,?)').run(value.at,JSON.stringify(value));db.prepare("DELETE FROM studio_chats WHERE julianday(at) < julianday('now','-14 days') OR id NOT IN (SELECT id FROM studio_chats ORDER BY id DESC LIMIT 100)").run();},
   async listChats(){return db.prepare("SELECT value FROM studio_chats WHERE julianday(at)>=julianday('now','-14 days') ORDER BY id DESC LIMIT 100").all().map(x=>JSON.parse(x.value));},
   async clearChats(){db.prepare('DELETE FROM studio_chats').run();},
   async getAnalytics(){const rows=db.prepare("SELECT day,event,count FROM studio_analytics WHERE day >= date('now','-29 days') ORDER BY day DESC").all();const days={};for(const {day,event,count} of rows)(days[day]??={day})[event]=count;return Object.values(days);},
   async addHistory(key,value){db.prepare('INSERT INTO studio_history (key,value,at) VALUES (?,?,?)').run(key,JSON.stringify(value),new Date().toISOString());db.prepare('DELETE FROM studio_history WHERE key=? AND id NOT IN (SELECT id FROM studio_history WHERE key=? ORDER BY id DESC LIMIT 10)').run(key,key);},
   async getHistory(){return db.prepare('SELECT key,value,at FROM studio_history ORDER BY id DESC LIMIT 40').all().map(x=>({...x,value:JSON.parse(x.value)}));},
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
   async createSession(hash,expires,meta={}){db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions(hash,expires,meta) VALUES (?,?,?)').run(hash,expires,JSON.stringify(meta));},
   async sessionValid(hash){return !!db.prepare('SELECT hash FROM sessions WHERE hash=? AND expires>?').get(hash,Date.now());},
   async deleteSession(hash){db.prepare('DELETE FROM sessions WHERE hash=?').run(hash);},
   close:()=>db.close()
 });
}
