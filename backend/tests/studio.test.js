import test from 'node:test';
import assert from 'node:assert/strict';
import {appearance,ai,extras,seo} from '../seed/studio.js';
import {validateStudio} from '../models/studio.js';
test('Studio settings validate and reject unsafe styles/urls',()=>{
 for(const [key,value] of Object.entries({appearance,ai,extras,seo}))assert.ok(validateStudio(key,value));
 assert.throws(()=>validateStudio('appearance',{...appearance,customCss:'.hero{background-image:url(https://example.org/x)}'}));
 assert.throws(()=>validateStudio('appearance',{...appearance,logo:'javascript:alert(1)'}));
 assert.throws(()=>validateStudio('appearance',{...appearance,sections:appearance.sections.slice(1)}));
 assert.equal(validateStudio('appearance',{...appearance,customCss:'.hero-copy { color: #123456; }'}).customCss,'.hero-copy{color:#123456}');
});
test('Studio authenticated persistence, privacy, history and analytics',async()=>{
 process.env.SQLITE_PATH=':memory:';process.env.DB_PROVIDER='sqlite';process.env.ADMIN_EMAIL='qa@example.com';process.env.ADMIN_PASSWORD='QA-password-123456';process.env.COOKIE_SECURE='false';process.env.PUBLIC_ORIGIN='';
 const {connectDatabase}=await import('../config/database.js');const {makeServer}=await import('../server.js');
 const db=await connectDatabase(),server=makeServer(db).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/api';let cookie='';
 const req=(p,method='GET',value)=>fetch(base+p,{method,headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},...(value!==undefined?{body:JSON.stringify(value)}:{})});
 try{
  const before=await (await req('/portfolio')).json();assert.equal(before.appearance.theme,'bento');assert.equal(before.ai.ollamaModel,undefined);
  assert.equal((await req('/admin/history')).status,401);
  assert.equal((await req('/admin/inbox')).status,401);
  assert.equal((await req('/analytics','POST',{event:'visit'})).status,200);
  assert.equal((await req('/analytics','POST',{event:'unrecognized'})).status,400);
  assert.equal((await req('/inquiry','POST',{name:'Test',email:'user@example.com',message:'Hiring inquiry',consent:false})).status,400);
  assert.equal((await req('/inquiry','POST',{name:'Test',email:'user@example.com',message:'Hiring inquiry',consent:true})).status,201);
  assert.equal((await req('/chatlog','POST',{question:'skills',answer:'React',consent:true})).status,404);
  const login=await req('/admin/login','POST',{email:'qa@example.com',password:'QA-password-123456'});cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await req('/admin/content/appearance','PUT',{...appearance,theme:'minimal',primary:'#2563eb'})).status,200);
  assert.equal((await req('/admin/content/ai','PUT',{...ai,chatLogging:true,features:{...ai.features,match:false}})).status,200);
  assert.equal((await req('/admin/content/extras','PUT',{...extras,blogs:[{id:'1',title:'Draft',body:'private draft',published:false},{id:'2',title:'Public',body:'public article',published:true}]})).status,200);
  assert.equal((await req('/chatlog','POST',{question:'skills',answer:'React',consent:true})).status,201);
  assert.equal((await req('/chatlog','POST',{question:'password details',answer:'x',consent:true})).status,400);
  const after=await (await req('/portfolio')).json();
  assert.equal(after.appearance.theme,'minimal');assert.equal(after.ai.features.match,false);assert.equal(after.extras.blogs.length,1);assert.equal(after.extras.blogs[0].title,'Public');
  assert.equal(after.inbox,undefined);assert.equal(after.chatlogs,undefined);
  const history=await (await req('/admin/history')).json();assert.ok(history.some(x=>x.key==='appearance'&&x.value.theme==='bento'));
  const analytics=await (await req('/admin/analytics')).json();assert.equal(analytics[0].visit,1);
  const inbox=await (await req('/admin/inbox')).json();assert.equal(inbox[0].category,'Recruiter');assert.equal((await req('/admin/inbox/'+inbox[0].id,'DELETE')).status,200);
  const chats=await (await req('/admin/chatlogs')).json();assert.equal(chats.length,1);assert.equal((await req('/admin/chatlogs','DELETE')).status,200);
 }finally{await new Promise(r=>server.close(r));await db.close()}
});
