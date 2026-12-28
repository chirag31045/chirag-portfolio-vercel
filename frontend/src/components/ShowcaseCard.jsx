import React,{useState} from 'react';
import GalleryViewer from './GalleryViewer.jsx';
import { Github,ExternalLink,Download,Image,BriefcaseBusiness } from 'lucide-react';

export function ShowcaseCard({item:p,template=false,onEngage}){
 const [active,setActive]=useState(null);
 const images=p.images||[];
 return <article data-project-id={template?undefined:p.id} className="project-card showcase" onClick={()=>onEngage?.()}>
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
   {active!==null&&images.length>0&&<GalleryViewer title={p.title} images={images} index={active} onClose={()=>setActive(null)}/>}
 </article>;
}
