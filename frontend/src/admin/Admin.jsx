import React,{useEffect,useState,useCallback} from 'react';
import { LayoutDashboard,FolderKanban,LayoutTemplate,FileText,UserRound,Code2,GraduationCap,BriefcaseBusiness,MessageCircle,Settings,LogOut,ExternalLink,Plus,Trash2,ArrowUp,ArrowDown,ImagePlus,Save,Eye,EyeOff,Menu,X,Moon,Sun,Upload,CheckCircle2,AlertCircle,RefreshCw,ShieldCheck,Download } from 'lucide-react';
import { api,uploadFile,uploadEducationFile } from '../api.js';
import DocumentViewer,{fileUrl,adminEducationUrl} from '../components/DocumentViewer.jsx';
import {AppearancePanel,AIControl,SeoPanel,ExtrasPanel,AnalyticsPanel,BackupPanel,InboxPanel} from '../studio/AdminStudio.jsx';
import {appearance,ai,seo,extras} from '../studio/config.js';
import {nextDefaults} from '../next/config.js';
import Builder from '../next/Builder.jsx';
import FactoryDesk from '../factory/FactoryDesk.jsx';
import RecordDesk from '../next/RecordDesk.jsx';
import NextAI from '../next/AITools.jsx';
import {AccessDesk,ActivityDesk,AdvancedAnalytics,IntegrationsDesk} from '../next/Operations.jsx';
import IdentityVault from './IdentityVault.jsx';
import {Popup,useConfirm,useToast} from '../components/Popup.jsx';

const tabs=[
 ['dashboard','Dashboard',LayoutDashboard],['appearance','Appearance studio',LayoutTemplate],['ai','AI Control Center',Code2],['advanced','Visual site builder',LayoutTemplate],['factory','Portfolio Factory',LayoutTemplate],['advancedai','Career AI lab',Code2],['career','Career workspace',BriefcaseBusiness],['business','Business workspace',FolderKanban],['advancedanalytics','Advanced analytics',LayoutDashboard],['integrations','Smart integrations',ExternalLink],['access','Access & security',ShieldCheck],['activity','Activity log',FileText],['extras','Publishing & features',Settings],['seo','SEO settings',ExternalLink],['analytics','Analytics',LayoutDashboard],['inbox','Inquiry inbox',MessageCircle],['backup','Backup & history',RefreshCw],['projects','Projects',FolderKanban],['templates','Templates',LayoutTemplate],['resume','Resume',FileText],['identity','Identity vault',ShieldCheck],['media','Media library',ImagePlus],
 ['profile','Profile & social links',UserRound],['hero','Hero section',Settings],['about','About me',UserRound],['skills','Technical skills',Code2],['experience','Experience',BriefcaseBusiness],['education','Education',GraduationCap],['certificate','Certificate',FileText],['contact','Contact section',MessageCircle]
];
const label=s=>s.replace(/([A-Z])/g,' $1').replace(/^./,x=>x.toUpperCase());
const listText=v=>(v||[]).join(', ');
const parseList=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const emptyItem=()=>({id:newId(),title:'',type:'',description:'',tags:[],images:[],github:'',liveUrl:'',file:'',downloadUrl:'',price:'',purchaseUrl:'',live:false,published:true,publishAt:''});

function Field({name,value,onChange,area=false,type='text',placeholder,required=false}){
 return <label className="admin-field"><span>{name}</span>{area?<textarea value={value??''} onChange={e=>onChange(e.target.value)} rows={4} placeholder={placeholder} required={required}/>:<input type={type} value={value??''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required}/>}</label>;
}
function CSVField({name,value,onChange}){
 const [raw,setRaw]=useState(listText(value));

 return <label className="admin-field"><span>{name}</span><input value={raw} onChange={e=>{setRaw(e.target.value);onChange(parseList(e.target.value));}} placeholder="Comma separated, e.g. React, Node.js"/></label>;
}
function UploadButton({kind,onUploaded,onError,disabled,label:caption='Upload file',multiple=false}){
 const [busy,setBusy]=useState(false);
 return <label className={'admin-upload '+(disabled||busy?'is-disabled':'')}>
  <Upload size={16}/>{busy?'Uploading…':caption}
  <input type="file" accept={kind==='image'?'image/png,image/jpeg,image/webp,image/gif':kind==='pdf'?'.pdf,application/pdf':kind==='document'||kind==='education'?'application/pdf,image/png,image/jpeg,image/webp,image/gif':'.zip,application/zip'} multiple={multiple} disabled={disabled||busy} onChange={async e=>{
   const files=[...e.target.files];e.target.value='';if(!files.length)return;
   setBusy(true);
   try{const uploaded=[];for(const file of files)uploaded.push(await (kind==='education'?uploadEducationFile(file):uploadFile(file,kind)));onUploaded(multiple?uploaded:uploaded[0]);}catch(err){onError(err);}finally{setBusy(false);}
  }}/>
 </label>;
}
function Status({notice}){
 return notice&&<div role={notice.type==='error'?'alert':'status'} className={'admin-notice '+notice.type}>{notice.type==='error'?<AlertCircle size={18}/>:<CheckCircle2 size={18}/>}<span>{notice.text}</span></div>;
}
function Login({onLogin}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[otp,setOtp]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null);
 async function submit(e){
  e.preventDefault();setBusy(true);setNotice(null);
  try{await api('/admin/login',{method:'POST',body:JSON.stringify({email,password,otp})});await onLogin();}
  catch(err){setNotice({type:'error',text:err.message});}finally{setBusy(false);}
 }
 return <div className="admin-login"><a href="/" className="admin-brand"><span className="brand-mark">&lt;/&gt;</span><strong>Portfolio.</strong></a>
  <form className="login-card" onSubmit={submit}>
    <div className="login-symbol"><UserRound size={28}/></div><h1>Admin sign in</h1><p>Manage your portfolio content and uploads.</p>
    <Status notice={notice}/>
    <Field name="Email address" type="email" required value={email} onChange={setEmail} placeholder="admin@example.com"/>
    <label className="admin-field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <Field name="Authenticator code (if enabled)" value={otp} onChange={setOtp} placeholder="6-digit code"/>
    <button className="admin-primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
    <a href="/" className="admin-back">← Back to portfolio</a>
   </form>
 </div>;
}
function ItemEditor({item,template,onChange,onError}){
 const update=(key,value)=>onChange({...item,[key]:value});
 const move=(i,delta)=>{const next=[...item.images];[next[i],next[i+delta]]=[next[i+delta],next[i]];update('images',next);};
 return <div className="admin-editor">
  <Field name="Publish on (optional date)" type="date" value={item.publishAt||''} onChange={v=>update('publishAt',v)}/>
  <div className="admin-grid2">
   <Field name="Title" value={item.title} onChange={v=>update('title',v)} required/>
   <Field name="Category / project type" value={item.type} onChange={v=>update('type',v)} placeholder="FULL STACK PROJECT"/>
  </div>
  <Field name="Description" value={item.description} onChange={v=>update('description',v)} area/>
  <CSVField name="Technologies / tags" value={item.tags} onChange={v=>update('tags',v)}/>
  <div className="admin-grid2"><Field name="GitHub URL" value={item.github} onChange={v=>update('github',v)} placeholder="https://github.com/..."/><Field name="Live website / demo URL" value={item.liveUrl} onChange={v=>update('liveUrl',v)} placeholder="https://..."/></div>
  <div className="admin-checks"><label><input type="checkbox" checked={item.published!==false} onChange={e=>update('published',e.target.checked)}/> Publish on portfolio</label><label><input type="checkbox" checked={!!item.live} onChange={e=>update('live',e.target.checked)}/> Show live badge</label></div>
  <div className="admin-upload-section"><div className="admin-section-line"><div><h3>Images</h3><p>First image is the cover. Use arrows to reorder. Up to 12 images, 4 MiB each.</p></div>
   <UploadButton kind="image" label="Add images" multiple disabled={item.images.length>=12} onError={onError} onUploaded={files=>{if(item.images.length+files.length>12){onError(new Error('Maximum 12 images per item.'));return;}update('images',[...item.images,...files.map(f=>f.url)]);}}/>
  </div>
  {item.images.length?<div className="admin-images">{item.images.map((url,i)=><div className="admin-image" key={url+i}><img src={url} alt={'Image '+(i+1)}/><div className="admin-image-label">{i===0?'Cover image':'Image '+(i+1)}</div><div className="admin-image-actions"><button type="button" disabled={i===0} title="Move earlier" aria-label="Move image earlier" onClick={()=>move(i,-1)}><ArrowUp size={15}/></button><button type="button" disabled={i===item.images.length-1} title="Move later" aria-label="Move image later" onClick={()=>move(i,1)}><ArrowDown size={15}/></button><button type="button" title="Remove image" aria-label="Remove image" onClick={()=>update('images',item.images.filter((_,n)=>i!==n))}><Trash2 size={15}/></button></div></div>)}</div>:<div className="admin-empty-small"><ImagePlus size={24}/> No images uploaded</div>}
  </div>
  {template&&<div className="admin-upload-section"><div className="admin-section-line"><div><h3>Template ZIP</h3><p>Public downloadable source file (maximum 4 MiB). Remove secrets or credentials before uploading.</p></div><UploadButton kind="zip" label={item.file?'Replace ZIP':'Upload ZIP'} onError={onError} onUploaded={f=>update('file',f.url)}/></div>
   <div className="admin-grid2"><Field name="Price label (optional)" value={item.price||""} onChange={v=>update("price",v)} placeholder="₹999 / Free"/><Field name="External purchase or inquiry URL" value={item.purchaseUrl||""} onChange={v=>update("purchaseUrl",v)} placeholder="https://..."/></div><Field name="External ZIP download URL (optional)" value={item.downloadUrl||""} onChange={v=>update("downloadUrl",v)} placeholder="https://... (for files larger than 4 MiB)"/>
   {item.file&&<div className="admin-file-row"><a href={item.file} download><FileText size={17}/> Download current ZIP</a><button className="admin-text-danger" type="button" onClick={()=>update('file','')}>Remove</button></div>}
  </div>}
 </div>;
}
function ItemsPanel({type,items,onChange,onError}){
 const confirmAction=useConfirm();
 const template=type==='templates',singular=template?'template':'project';
 const [selected,setSelected]=useState(items[0]?.id||null),[search,setSearch]=useState('');
 const item=items.find(x=>x.id===selected);
 function add(){const p=emptyItem();onChange([...items,p]);setSelected(p.id);setSearch('');}
 async function del(id){if(await confirmAction({title:'Remove '+singular+'?',description:'“'+(item?.title||singular)+'” will be removed from the draft. Save changes to publish the removal.',tone:'danger',confirmLabel:'Remove '+singular})){const next=items.filter(p=>p.id!==id);onChange(next);setSelected(next[0]?.id||null);}}
 function move(id,delta){const next=[...items],i=next.findIndex(x=>x.id===id);if(i+delta<0||i+delta>=next.length)return;[next[i],next[i+delta]]=[next[i+delta],next[i]];onChange(next);}
 return <div className="admin-items">
  <div className="admin-item-list">
   <div className="admin-section-line"><h3>{items.length} {type}</h3><button className="admin-primary admin-small" type="button" onClick={add}><Plus size={17}/> Add</button></div>
   <input className="admin-search" type="search" placeholder={'Search '+type} value={search} onChange={e=>setSearch(e.target.value)}/>
   {items.filter(p=>(p.title||'New '+singular).toLowerCase().includes(search.toLowerCase())).map(p=><div className={'admin-list-row '+(p.id===selected?'selected':'')} key={p.id}>
    <button type="button" className="admin-item-select" onClick={()=>setSelected(p.id)}>{p.images?.[0]?<img src={p.images[0]} alt=""/>:<span className="admin-thumb-placeholder"><FolderKanban size={19}/></span>}<span><strong>{p.title||'New '+singular}</strong><small>{p.published!==false?'Published':'Draft'}</small></span></button>
    <div className="admin-order"><button type="button" aria-label="Move item up" disabled={items.indexOf(p)===0} onClick={()=>move(p.id,-1)}><ArrowUp size={14}/></button><button type="button" aria-label="Move item down" disabled={items.indexOf(p)===items.length-1} onClick={()=>move(p.id,1)}><ArrowDown size={14}/></button></div>
   </div>)}
   {!items.length&&<div className="admin-empty-small">Add your first {singular}.</div>}
  </div>
  <div className="admin-surface admin-item-main">{item?<><div className="admin-section-line"><h2>{item.title||'New '+singular}</h2><button className="admin-danger" type="button" onClick={()=>del(item.id)}><Trash2 size={16}/> Delete</button></div><ItemEditor key={item.id} item={item} template={template} onError={onError} onChange={p=>onChange(items.map(x=>x.id===p.id?p:x))}/></>:<div className="admin-empty"><FolderKanban size={40}/><h3>No {singular} selected</h3><p>Select an item or add a new one.</p><button className="admin-primary" type="button" onClick={add}><Plus size={17}/> Add {singular}</button></div>}</div>
 </div>;
}
function MediaPanel({dirty,onError}){
 const confirmAction=useConfirm(),toast=useToast();
 const [files,setFiles]=useState(null),[busy,setBusy]=useState(false);
 async function load(){try{setFiles(await api('/admin/media'));}catch(e){onError(e);}}
 useEffect(()=>{load();},[]);
 async function remove(file){
  if(dirty){onError(new Error('Save or discard pending content changes before deleting files.'));return;}
  if(!await confirmAction({title:'Delete file permanently?',description:'“'+file.name+'” will be deleted from storage. This cannot be undone.',tone:'danger',confirmLabel:'Delete file'}))return;
  setBusy(true);try{await api('/admin/media/'+file.id,{method:'DELETE'});await load();toast('File deleted.');}catch(e){onError(e);}finally{setBusy(false);}
 }
 return <div className="admin-surface"><div className="admin-section-line"><div><h2>Uploaded files</h2><p>Files in use cannot be deleted. Remove an image or document from its section and save first.</p></div><button className="admin-outline" onClick={load}><RefreshCw size={16}/> Refresh</button></div>
 {dirty&&<p className="admin-hint">Save pending content changes before permanently deleting files.</p>}
 {files===null?<p>Loading files…</p>:files.length?files.map(file=><div className="admin-file-row admin-media-row" key={file.id}><div className="admin-media-name">{file.mime.startsWith('image/')?<img src={file.url} alt=""/>:<FileText size={24}/>}<div><a href={file.url} target="_blank" rel="noreferrer">{file.name}</a><small>{file.mime} · {file.scope==='education'?'Education · ':''}{file.inUse?'In use':'Unused'}</small></div></div><button className="admin-danger" disabled={busy||file.inUse||dirty} onClick={()=>remove(file)}><Trash2 size={15}/> Delete</button></div>):<div className="admin-empty-small">No uploaded files.</div>}</div>;
}
function DocumentActions({doc,privateDocument=false}){
 const [open,setOpen]=useState(false);
 const close=useCallback(()=>setOpen(false),[]);
 return <><div className="admin-document-actions"><button type="button" className="admin-outline admin-small" onClick={()=>setOpen(true)}><Eye size={15}/> Preview</button><a className="admin-outline admin-small" href={fileUrl(doc.file,'download')} download><Download size={15}/> Download</a></div>{open&&<DocumentViewer title={doc.title} documents={[doc]} onClose={close} privateDocument={privateDocument}/>}</>;
}
function EducationDocuments({record,onChange,onError}){
 const confirmAction=useConfirm();
 const docs=record.documents||[];
 const update=(id,value)=>onChange(old=>old.map(d=>d.id===id?{...d,...value}:d));
 const add=(kind,file)=>{
  const title=kind==='degree'?'Degree certificate':kind==='marksheet'?'Marksheet':'Other document';
  const doc={id:newId(),title,kind,file:file.url,mime:file.mime,published:false};
  onChange(old=>[...old,doc]);
 };
 return <div className="admin-edu-documents">
  <div className="admin-section-line"><div><h3>Degree & marksheets</h3><p>Upload PDF or image documents. They stay private until you explicitly publish and save them.</p></div><span className="admin-doc-count">{docs.length} documents</span></div>
  <div className="admin-document-actions">
    <UploadButton kind="education" label="Add degree" disabled={docs.length>=20} onError={onError} onUploaded={f=>add('degree',f)}/>
    <UploadButton kind="education" label="Add marksheet" disabled={docs.length>=20} onError={onError} onUploaded={f=>add('marksheet',f)}/>
    <UploadButton kind="education" label="Add other document" disabled={docs.length>=20} onError={onError} onUploaded={f=>add('other',f)}/>
  </div>
  {!docs.length&&<div className="admin-empty-small"><FileText size={24}/> No degree or marksheet uploaded yet</div>}
  {docs.map(d=><div className="admin-edu-document" key={d.id}>
   <div className="admin-section-line"><div className="admin-edu-doc-title"><FileText size={22}/><span>{d.title||'Document'}</span></div><span className={'vault-pill '+(d.published?'stored':'')}>{d.published?'Published':'Private draft'}</span></div>
   <div className="admin-grid2"><Field name="Document title" value={d.title} onChange={v=>update(d.id,{title:v})}/><label className="admin-field"><span>Document type</span><select value={d.kind} onChange={e=>update(d.id,{kind:e.target.value})}><option value="degree">Degree</option><option value="marksheet">Marksheet</option><option value="other">Other document</option></select></label></div>
   <div className="admin-checks"><label><input type="checkbox" checked={d.published===true} onChange={async e=>{const checked=e.target.checked;if(!checked||await confirmAction({title:'Publish this document?',description:'After Save changes, anyone can view and download it. Confirm that sensitive personal details have been redacted.',tone:'privacy',confirmLabel:'Publish to draft'}))update(d.id,{published:checked});}}/> Publish on public portfolio</label></div>
   <div className="admin-document-actions"><DocumentActions doc={{title:d.title,file:adminEducationUrl(d.file),mime:d.mime||'application/pdf'}} privateDocument/><UploadButton kind="education" label="Replace" onError={onError} onUploaded={f=>update(d.id,{file:f.url,mime:f.mime,published:false})}/><button className="admin-danger admin-small" type="button" onClick={async()=>{if(await confirmAction({title:'Remove education document?',description:'Remove this document from the education record. Save changes, then delete the unused file in Media library if needed.',tone:'danger',confirmLabel:'Remove document'}))onChange(old=>old.filter(x=>x.id!==d.id));}}><Trash2 size={15}/> Remove</button></div>
  </div>)}
  <p className="admin-hint">Do not publish Aadhaar, PAN, roll numbers or unnecessary personal details. Redact them before uploading public copies.</p>
 </div>;
}
function SectionEditor({section,value,onChange,onError}){
 const confirmAction=useConfirm();
 const update=(key,v)=>onChange({...value,[key]:v});
 if(section==='resume')return <div className="admin-surface admin-upload-section"><div className="admin-section-line"><div><h2>Resume PDF</h2><p>Upload the resume visitors will download from the website. Max 4 MiB.</p></div><UploadButton kind="pdf" label={value?.file?'Replace PDF':'Upload PDF'} onError={onError} onUploaded={f=>onChange({file:f.url,name:f.name})}/></div>
 {value?.file?<div className="admin-file-row"><span className="admin-edu-doc-title"><FileText size={20}/>{value.name}</span><DocumentActions doc={{title:value.name,file:value.file,mime:"application/pdf"}}/><button className="admin-text-danger" type="button" onClick={async()=>{if(await confirmAction({title:"Remove resume?",description:"The resume will be removed from the draft. Save changes to update your portfolio.",tone:"danger",confirmLabel:"Remove resume"}))onChange(null)}}>Remove</button></div>:<div className="admin-empty-small"><FileText size={22}/> No resume uploaded</div>}</div>;
 if(section==='education')return <div className="admin-surface"><div className="admin-section-line"><h2>Education records</h2><button type="button" className="admin-primary" onClick={()=>onChange(old=>[...old,{id:newId(),degree:'',year:'',school:'',badge:'',logo:'',documents:[]}])}><Plus size={17}/> Add education</button></div>
 {value.map((x,i)=><div className="admin-education" key={x.id}><div className="admin-section-line"><strong>{x.degree||'New record'}</strong><button className="admin-danger" type="button" onClick={async()=>{if(await confirmAction({title:'Remove education record?',description:'This record and its document references will be removed from the draft. Save changes to apply.',tone:'danger',confirmLabel:'Remove record'}))onChange(old=>old.filter(e=>e.id!==x.id))}}><Trash2 size={16}/> Remove</button></div>
  <div className="admin-grid2">{['degree','school','year','badge'].map(k=><Field key={k} name={label(k)} value={x[k]} onChange={v=>onChange(old=>old.map(e=>e.id===x.id?{...e,[k]:v}:e))}/>)}</div>
  <div className="admin-logo-row">{x.logo&&<img src={x.logo} alt="Institute logo"/>}<UploadButton kind="image" label="Upload logo" onError={onError} onUploaded={f=>onChange(old=>old.map(e=>e.id===x.id?{...e,logo:f.url}:e))}/>{x.logo&&<button type="button" className="admin-text-danger" onClick={()=>onChange(old=>old.map(e=>e.id===x.id?{...e,logo:''}:e))}>Remove logo</button>}</div>
  <EducationDocuments record={x} onError={onError} onChange={mutate=>onChange(old=>old.map(e=>e.id===x.id?{...e,documents:mutate(e.documents||[])}:e))}/>
 </div>)}</div>;
 if(section==='certificate')return <div className="admin-surface admin-editor">{['title','description'].map(k=><Field key={k} name={label(k)} value={value[k]} onChange={v=>update(k,v)}/>)}<div className="admin-section-line"><div><h3>Certificate PDF or image</h3><p>This document will be public after Save changes. Do not upload confidential IDs here.</p></div><UploadButton kind="document" label="Upload certificate" onError={onError} onUploaded={f=>onChange({...value,file:f.url,mime:f.mime})}/></div>{value.file&&<div className="admin-file-row"><span className="admin-edu-doc-title"><FileText size={17}/> Certificate</span><DocumentActions doc={{title:value.title,file:value.file,mime:value.mime||"application/pdf"}}/><button className="admin-text-danger" type="button" onClick={()=>onChange({...value,file:"",mime:""})}>Remove document</button></div>}</div>;
 return <div className="admin-surface admin-editor">{Object.entries(value).map(([k,v])=>Array.isArray(v)?<CSVField key={k} name={label(k)} value={v} onChange={x=>update(k,x)}/>:<Field key={k} name={label(k)} value={v} onChange={x=>update(k,x)} area={['copy','statement','first','second','description','frontend','backend','database'].includes(k)} />)}</div>;
}
export default function Admin(){
 const confirmAction=useConfirm(),toast=useToast();
 const [isMobile,setIsMobile]=useState(()=>window.innerWidth<=1024);
 useEffect(()=>{const media=window.matchMedia('(max-width:1024px)');const change=()=>setIsMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const [principal,setPrincipal]=useState({role:'owner',email:''});
 const [dark,setDark]=useState(()=>localStorage.getItem('chirag-theme')==='dark');
 const [state,setState]=useState('loading'),[data,setData]=useState(null),[saved,setSaved]=useState(null),[tab,setTab]=useState('dashboard'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[navOpen,setNavOpen]=useState(false);
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('chirag-theme',dark?'dark':'light');},[dark]);
 useEffect(()=>{document.title='Portfolio Admin';let alive=true;Promise.all([api('/admin/content'),api('/admin/next/session')]).then(([d,p])=>{if(alive){setPrincipal(p);const merged={appearance,ai,seo,extras,advanced:nextDefaults,...d};setData(merged);setSaved(merged);setState('ready');}}).catch(e=>{if(alive){setState('login');if(e.status!==401)setNotice({type:'error',text:e.message});}});return()=>{alive=false;};},[]);
 const dirty=!!data&&!!saved&&JSON.stringify(data)!==JSON.stringify(saved);
 useEffect(()=>{if(!navOpen)return;const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))setNavOpen(false);};const resize=()=>{if(window.innerWidth>1024)setNavOpen(false);};window.addEventListener('keydown',escape);window.addEventListener('resize',resize);return()=>{window.removeEventListener('keydown',escape);window.removeEventListener('resize',resize)};},[navOpen]);
 useEffect(()=>{const handler=e=>{if(dirty){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler);},[dirty]);
 async function loginComplete(){const [d,p]=await Promise.all([api('/admin/content'),api('/admin/next/session')]);setPrincipal(p);const merged={appearance,ai,seo,extras,advanced:nextDefaults,...d};setData(merged);setSaved(merged);setState('ready');setNotice(null);}
 function navigateDraft(key,mutate){setData(old=>({...old,[key]:mutate(old[key])}));setTab(key);}
 function error(e){setNotice({type:'error',text:e.message});toast(e.message,'error');if(e.status===401){setState('login');}}
 async function save(){
  setBusy(true);setNotice(null);
  try{
   // Save every changed section, preserving the other content in the database.
   for(const key of Object.keys(data)){
    if(JSON.stringify(data[key])===JSON.stringify(saved[key]))continue;
    const res=await api('/admin/content/'+key,{method:'PUT',body:JSON.stringify(data[key])});
    setSaved(s=>({...s,[key]:res.value}));
    setData(s=>({...s,[key]:res.value}));
   }
   setNotice({type:'success',text:'Changes saved. Published content is now available on the portfolio.'});toast('Your portfolio changes are saved.');
  }catch(e){error(e);}finally{setBusy(false);}
 }
 async function logout(){
  if(dirty&&!await confirmAction({title:'Discard unsaved changes?',description:'You have changes that have not been saved. Signing out will discard them.',tone:'logout',confirmLabel:'Discard & sign out'}))return;
  try{await api('/admin/logout',{method:'POST'});setData(null);setSaved(null);setState('login');setTab('dashboard');setNotice(null);}catch(e){error(e);}
 }
 const choose=key=>{if(principal.role==='editor'&&!['dashboard','appearance','advanced','advancedai','ai','seo','extras','projects','templates','profile','hero','about','skills','experience','contact','access'].includes(key)){toast('Editor access is restricted.','error');return;}if(principal.role!=='owner'&&key==='identity')return;setTab(key);setNavOpen(false);};
 if(state==='loading')return <div className="admin-login"><p>Loading admin…</p></div>;
 if(state!=='ready')return <><Login onLogin={loginComplete}/>{notice&&<div className="admin-login-error"><Status notice={notice}/></div>}</>;
 const update=value=>setData(prev=>({...prev,[tab]:typeof value==='function'?value(prev[tab]):value}));
 const allowedTabs=tabs.filter(([id])=>principal.role==='owner'||principal.role==='admin'&&id!=='identity'||principal.role==='editor'&&['dashboard','appearance','advanced','advancedai','ai','seo','extras','projects','templates','profile','hero','about','skills','experience','contact','access'].includes(id));
 const current= tabs.find(t=>t[0]===tab);
 const sidebar=<aside id="admin-sidebar" className={'admin-sidebar '+(navOpen?'open':'')}>
    <div className="admin-sidebar-header"><a href="/" className="admin-brand"><span className="brand-mark">&lt;/&gt;</span><div><strong>{data.profile.name.split(' ')[0]}.</strong><small>Portfolio Studio</small></div></a><button type="button" className="admin-drawer-close popup-icon" aria-label="Close sidebar" data-popup-focus onClick={()=>setNavOpen(false)}><X size={19}/></button></div>
    <nav aria-label="Admin navigation" className="admin-sidebar-menu">{allowedTabs.map(([id,name,Icon])=><button type="button" key={id} className={tab===id?'active':''} onClick={()=>choose(id)}><Icon size={18}/>{name}</button>)}</nav>
    <div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer"><ExternalLink size={18}/> View website</a><button type="button" onClick={logout}><LogOut size={18}/> Sign out</button></div>
  </aside>;
 return <div className="admin-shell">
  {!isMobile?sidebar:navOpen&&<Popup title="Admin navigation" variant="drawer" onClose={()=>setNavOpen(false)}>{sidebar}</Popup>}
  <main className="admin-main">
   <header className="admin-topbar"><div><button className="admin-mobile-toggle" type="button" onClick={()=>setNavOpen(!navOpen)} aria-label="Toggle sidebar" aria-controls="admin-sidebar" aria-expanded={navOpen}>{navOpen?<X/>:<Menu/>}</button><span className="admin-breadcrumb">Portfolio / {current[1]}</span></div><div><span className="admin-save-state">{dirty?'Unsaved changes':'All changes saved'}</span><button className="admin-icon-button" onClick={()=>setDark(!dark)} aria-label="Toggle theme">{dark?<Sun size={19}/>:<Moon size={19}/>}</button><button type="button" className="admin-primary" disabled={!dirty||busy} onClick={save}><Save size={17}/><span>{busy?'Saving…':'Save changes'}</span></button></div></header>
   <div className="admin-body"><div className="admin-page-heading"><div><h1>{current[1]}</h1><p>{tab==='dashboard'?'Overview of your website content.':tab==='projects'?'Manage portfolio projects, screenshots and links.':tab==='templates'?'Manage downloadable templates and previews.':['career','business','factory','access','activity','advancedanalytics','integrations'].includes(tab)?'Private workspace. Records save independently of website drafts.':tab==='identity'?'Private, encrypted storage for Aadhaar and PAN. Changes save immediately.':'Edit this website section and save your changes.'}</p></div><a className="admin-outline" href="/" target="_blank" rel="noreferrer"><Eye size={17}/> Preview site</a></div>
   <Status notice={notice}/>
   {tab==='dashboard'?<><div className="admin-stats">{[
    ['Projects',data.projects.length,FolderKanban,'projects'],['Templates',data.templates.length,LayoutTemplate,'templates'],['Published',data.projects.filter(p=>p.published!==false).length+data.templates.filter(p=>p.published!==false).length,Eye,'projects'],['Resume',data.resume?.file?'Ready':'Missing',FileText,'resume']
   ].map(([name,count,Icon,id])=><button className="admin-stat" key={name} onClick={()=>choose(id)}><Icon size={22}/><span>{name}</span><strong>{count}</strong></button>)}</div><div className="admin-surface admin-dashboard-actions"><h2>Quick actions</h2><div>{[['advanced','Visual site builder',LayoutTemplate],['factory','Portfolio Factory',LayoutTemplate],['career','Career workspace',BriefcaseBusiness],['business','Business workspace',FolderKanban],['appearance','Customize design',LayoutTemplate],['ai','AI Control Center',Code2],['analytics','Visitor analytics',LayoutDashboard],['projects','Manage projects',FolderKanban],['templates','Manage templates',LayoutTemplate],['resume','Upload resume',Upload],['profile','Edit profile',UserRound]].map(([id,name,Icon])=><button key={id} className="admin-outline" onClick={()=>choose(id)}><Icon size={18}/>{name}</button>)}</div>{!data.resume?.file&&<p className="admin-hint">Upload your resume PDF so the download button is available on your public website.</p>}</div></>:<fieldset disabled={busy} className="admin-fieldset">{tab==='factory'?<FactoryDesk/>:tab==='advanced'?<Builder value={data.advanced} onChange={update} appearance={data.appearance} onAppearance={v=>setData(old=>({...old,appearance:v}))} data={data}/>:tab==='advancedai'?<NextAI data={data} onApply={v=>navigateDraft('appearance',()=>v)}/>:tab==='career'||tab==='business'?<RecordDesk key={tab} group={tab} data={data} onError={error} onPublish={r=>{setData(old=>({...old,advanced:{...old.advanced,testimonials:[...old.advanced.testimonials.filter(t=>t.id!==r.id),{id:r.id,name:r.name,message:r.message,rating:r.rating}]}}));toast('Testimonial added to website draft. Click Save changes to publish.')}}/>:tab==='access'?<AccessDesk principal={principal} onError={error}/>:tab==='activity'?<ActivityDesk/>:tab==='advancedanalytics'?<AdvancedAnalytics data={data}/>:tab==='integrations'?<IntegrationsDesk/>:tab==='appearance'?<AppearancePanel data={data} value={data.appearance} onChange={update} onError={error}/>:tab==='ai'?<AIControl data={data} value={data.ai} onChange={update} onError={error} onNavigate={navigateDraft}/>:tab==='seo'?<SeoPanel value={data.seo} onChange={update} onError={error}/>:tab==='extras'?<ExtrasPanel value={data.extras} onChange={update}/>:tab==='inbox'?<InboxPanel data={data} onError={error}/>:tab==='analytics'?<AnalyticsPanel onError={error}/>:tab==='backup'?<BackupPanel data={data} onRestore={patch=>setData(old=>({...old,...patch}))} onError={error}/>:tab==='identity'?<IdentityVault onError={error}/>:tab==='media'?<MediaPanel dirty={dirty} onError={error}/>:tab==='projects'||tab==='templates'?<ItemsPanel key={tab} type={tab} items={data[tab]} onChange={update} onError={error}/>:<SectionEditor key={tab} section={tab} value={data[tab]} onChange={update} onError={error}/>}</fieldset>}
   </div>
  </main>
 </div>;
}
