import React,{useEffect,useState,useCallback} from 'react';
import { ShieldCheck,LockKeyhole,UnlockKeyhole,Upload,FileText,Eye,Download,Trash2,AlertCircle,CheckCircle2 } from 'lucide-react';
import { api,uploadIdentityFile } from '../api.js';
import DocumentViewer,{fileUrl} from '../components/DocumentViewer.jsx';
import {useConfirm,useToast} from '../components/Popup.jsx';

const slots=[
 ['aadhaar-front','Aadhaar card','Front or complete PDF'],
 ['aadhaar-back','Aadhaar back','Optional'],
 ['pan-front','PAN card','Front or complete PDF'],
 ['pan-back','PAN back','Optional']
];
export default function IdentityVault({onError}){
 const confirmAction=useConfirm(),toast=useToast();
 const [state,setState]=useState(null),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(null),[viewer,setViewer]=useState(null);
 const closeViewer=useCallback(()=>setViewer(null),[]);
 function error(e){
  setMessage({error:true,text:e.message});
  if(e.status===401)onError(e);
  if(e.status===423){setViewer(null);setState(s=>s&&({...s,unlocked:false,documents:[]}));}
 }
 async function load(){
  try{const data=await api('/admin/identity');setState(data);if(!data.unlocked)setViewer(null);}
  catch(e){error(e);}
 }
 useEffect(()=>{load();},[]);
 useEffect(()=>{if(!state?.unlocked)return;const timer=setInterval(load,30000);return()=>clearInterval(timer);},[state?.unlocked]);
 async function unlock(e){
  e.preventDefault();setBusy(true);setMessage(null);
  try{setState(await api('/admin/identity/unlock',{method:'POST',body:JSON.stringify({password})}));setMessage({text:'Vault unlocked for 10 minutes.'});}
  catch(e){error(e);}finally{setPassword('');setBusy(false);}
 }
 async function lock(){
  setBusy(true);setViewer(null);setMessage(null);
  try{await api('/admin/identity/lock',{method:'POST'});setState(s=>({...s,unlocked:false,documents:[]}));setMessage({text:'Vault locked.'});}
  catch(e){error(e);}finally{setBusy(false);}
 }
 async function upload(slot,file){
  if(!file)return;
  setBusy(true);setMessage(null);
  try{const doc=await uploadIdentityFile(slot,file);setState(s=>({...s,documents:[...s.documents.filter(x=>x.slot!==slot),doc]}));setMessage({text:'Identity document stored in the encrypted vault.'});}
  catch(e){error(e);}finally{setBusy(false);}
 }
 async function remove(slot){
  if(!await confirmAction({title:'Delete confidential document?',description:'This encrypted identity file will be permanently removed from the vault. This cannot be undone.',tone:'danger',confirmLabel:'Delete document'}))return;
  setBusy(true);setMessage(null);
  try{await api('/admin/identity/'+slot,{method:'DELETE'});setState(s=>({...s,documents:s.documents.filter(x=>x.slot!==slot)}));setMessage({text:'Identity document deleted.'});toast('Confidential document deleted.');}
  catch(e){error(e);}finally{setBusy(false);}
 }
 const docFor=slot=>state?.documents?.find(d=>d.slot===slot);
 return <div className="admin-surface vault-panel">
  <div className="vault-heading"><div className="vault-icon"><ShieldCheck size={28}/></div><div><h2>Confidential identity documents</h2><p>Aadhaar and PAN files are separate from public portfolio and media library. Upload only what you need.</p></div></div>
  {message&&<div className={'admin-notice '+(message.error?'error':'success')} role={message.error?'alert':'status'}>{message.error?<AlertCircle size={17}/>:<CheckCircle2 size={17}/>}<span>{message.text}</span></div>}
  {!state?<p className="admin-hint">Checking vault configuration…</p>:!state.configured?<div className="vault-setup"><LockKeyhole size={30}/><div><h3>Encryption key required</h3><p>Generate a private 32-byte key and set IDENTITY_ENCRYPTION_KEY in backend/.env and your backend Vercel environment. Restart or redeploy. See README.</p><p>Keep the key backed up securely; losing it makes saved identity files unreadable.</p></div></div>:!state.unlocked?
   <form className="vault-unlock" onSubmit={unlock}><LockKeyhole size={32}/><h3>Vault locked</h3><p>Verify your admin password to access confidential files for 10 minutes.</p><label className="admin-field"><span>Admin password</span><input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="admin-primary" type="submit" disabled={busy}><UnlockKeyhole size={17}/>{busy?'Unlocking…':'Unlock vault'}</button></form>:
   <><div className="vault-status"><span><ShieldCheck size={17}/> Unlocked · auto-lock after 10 minutes</span><button type="button" className="admin-outline" disabled={busy} onClick={lock}><LockKeyhole size={16}/> Lock vault</button></div>
   <div className="vault-grid">{slots.map(([slot,title,subtitle])=>{
    const doc=docFor(slot),base='/api/admin/identity/'+slot;
    return <section className="vault-slot" key={slot}><div className="vault-slot-heading"><div className="vault-slot-icon"><FileText size={24}/></div><div><h3>{title}</h3><p>{subtitle}</p></div></div>
      <span className={'vault-pill '+(doc?'stored':'')}>{doc?'Encrypted and stored':'Not uploaded'}</span>
      {doc&&<small className="admin-hint">{(doc.size/1024).toFixed(0)} KB · {new Date(doc.updatedAt).toLocaleDateString()}</small>}
      <label className={'admin-upload '+(busy?'is-disabled':'')}><Upload size={16}/>{doc?'Replace document':'Upload document'}<input aria-label={'Upload '+title} type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';upload(slot,file);}}/></label>
      {doc&&<div className="vault-actions"><button type="button" className="admin-outline" disabled={busy} onClick={()=>setViewer({title,documents:[{title,file:base,mime:doc.mime}]})}><Eye size={15}/> View</button><a className="admin-outline" href={fileUrl(base,'download')} download><Download size={15}/> Download</a><button type="button" className="admin-danger" disabled={busy} onClick={()=>remove(slot)}><Trash2 size={15}/> Delete</button></div>}
     </section>;
   })}</div><p className="admin-hint">PDF or image, maximum 4 MiB per file. Vault changes save immediately. Files cannot be published; downloading creates a copy on your device.</p></>}
  {viewer&&state?.unlocked&&<DocumentViewer title={viewer.title} documents={viewer.documents} onClose={closeViewer} privateDocument/>}
 </div>;
}
