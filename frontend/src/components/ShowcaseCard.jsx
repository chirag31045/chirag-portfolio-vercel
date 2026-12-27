import React,{useState,useEffect} from 'react';
import { createPortal } from 'react-dom';
import { Github,ExternalLink,Download,Image,ChevronLeft,ChevronRight,X,BriefcaseBusiness } from 'lucide-react';

export function ShowcaseCard({item:p,template=false,onEngage}){
 const [active,setActive]=useState(null);
 const images=p.images||[];
 useEffect(()=>{
   if(active===null)return;
   const handler=e=>{if(e.key==='Escape')setActive(null);if(e.key==='ArrowRight')setActive(i=>(i+1)%images.length);if(e.key==='ArrowLeft')setActive(i=>(i-1+images.length)%images.length);};
   document.addEventListener('keydown',handler);
   return ()=>document.removeEventListener('keydown',handler);
 },[active,images.length]);
 return <article className="project-card showcase" onClick={()=>onEngage?.()}>
   {images.length>0?<button className="project-cover" onClick={()=>setActive(0)} aria-label={'View '+p.title+' screenshots'}>
    <img src={images[0]} alt={p.title+' cover'} loading="lazy"/><span><Image size={14}/> {images.length} {images.length===1?'image':'images'}</span>
   </button>:<div className="project-cover placeholder-cover"><BriefcaseBusiness size={35}/><span>{template?'Template':'Project'}</span></div>}
   <div className="showcase-content">
    <div className="project-head"><span>{p.type|| (template?'WEBSITE TEMPLATE':'PROJECT')}</span>{p.live&&<b className="live-dot"><i/> LIVE</b>}</div>
    <h3>{p.title}</h3><p>{p.description}</p>
    <div className="chips">{(p.tags||[]).map(t=><span key={t}>{t}</span>)}</div>
    {template&&p.price&&<strong className="template-price">{p.price}</strong>}
    <div className="showcase-links">
    {template&&p.purchaseUrl&&<a href={p.purchaseUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Purchase / inquire</a>}
    {p.github&&<a href={p.github} target="_blank" rel="noreferrer"><Github size={16}/> GitHub <ExternalLink size={13}/></a>}
    {p.liveUrl&&<a href={p.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> {template?'Preview':'Live demo'}</a>}
    {template&&(p.file||p.downloadUrl)&&<a href={p.file||p.downloadUrl} download={p.file?true:undefined} target={p.file?undefined:"_blank"} rel="noreferrer"><Download size={16}/> Download ZIP</a>}
    {!template&&!p.github&&!p.liveUrl&&p.live&&<span className="company-project"><BriefcaseBusiness size={16}/> Live Company Project</span>}
    </div>
   </div>
   {active!==null&&createPortal(<div className="gallery-overlay" role="dialog" aria-modal="true" aria-label={p.title+' screenshots'} onClick={()=>setActive(null)}>
     <div className="gallery-panel" onClick={e=>e.stopPropagation()}>
      <div className="gallery-heading"><strong>{p.title}</strong><button autoFocus onClick={()=>setActive(null)} aria-label="Close gallery"><X/></button></div>
      <img src={images[active]} alt={p.title+' screenshot '+(active+1)}/>
      <div className="gallery-controls"><button onClick={()=>setActive((active-1+images.length)%images.length)} aria-label="Previous image"><ChevronLeft/></button><span>{active+1} / {images.length}</span><button onClick={()=>setActive((active+1)%images.length)} aria-label="Next image"><ChevronRight/></button></div>
     </div>
   </div>,document.body)}
 </article>;
}
