import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('Existing database upgrades without resetting user content',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'portfolio-upgrade-'));
 const file=join(dir,'legacy.sqlite');
 const old=new DatabaseSync(file);
 old.exec('CREATE TABLE sections(key TEXT PRIMARY KEY,value TEXT NOT NULL);CREATE TABLE assets(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,bytes BLOB NOT NULL)');
 old.prepare('INSERT INTO sections VALUES (?,?)').run('certificate',JSON.stringify({title:'My edited title',description:'Keep this description',file:'/Chirag_Kumawat_Full_Stack_Java_Certificate.pdf'}));
 old.prepare('INSERT INTO assets VALUES (?,?,?,?)').run('legacy-id','old.png','image/png',Buffer.from([1,2,3]));
 old.close();
 process.env.SQLITE_PATH=file;process.env.DB_PROVIDER='sqlite';
 const {connectDatabase}=await import('../config/database.js');
 let db;
 try{
  db=await connectDatabase();
  const content=await db.getContent();
  assert.equal(content.certificate.title,'My edited title');
  assert.match(content.certificate.file,/^\/api\/files\//);
  assert.equal((await db.getAsset(content.certificate.file.split('/').pop())).mime,'application/pdf');
  assert.equal((await db.getAsset('legacy-id')).scope,'public');
  assert.deepEqual((await db.getAsset('legacy-id')).bytes,Buffer.from([1,2,3]));
  assert.deepEqual(await db.listIdentities(),[]);
 }finally{if(db)await db.close();rmSync(dir,{recursive:true,force:true});}
});
