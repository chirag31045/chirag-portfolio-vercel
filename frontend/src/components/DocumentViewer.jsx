import React,{useEffect,useState} from 'react';
import {Download,ExternalLink,FileText,Image as ImageIcon,ChevronLeft,ChevronRight,Maximize2,Minimize2,ZoomIn,ZoomOut,ShieldCheck,LoaderCircle,AlertCircle} from 'lucide-react';
import {Popup,PopupHeader} from './Popup.jsx';

export function fileUrl(file,action){if(!file)return '';return file+(file.includes('?')?'&':'?')+action+'=1';}
export function adminEducationUrl(file){return file?.replace('/api/education-files/','/api/admin/education-files/')||'';}

/** Public PDF/image and locally retrieved private bytes use the same viewer.
 * Private files are never routed through an external document service. */
export default function DocumentViewer({title,documents=[],onClose,privateDocument=false}){
 const [index,setIndex]=useState(0),[expanded,setExpanded]=useState(false),[zoom,setZoom]=useState(100),[privateUrl,setPrivateUrl]=useState(''),[previewError,setPreviewError]=useState(''),[ready,setReady]=useState(false);
 const doc=documents[index]||documents[0],url=doc&&fileUrl(doc.file,'preview'),isImage=doc?.mime?.startsWith('image/');
 useEffect(()=>{setPreviewError('');setPrivateUrl('');setReady(false);setZoom(100);
  if(!privateDocument||!url)return;
  const controller=new AbortController();let objectUrl='';
  fetch(url,{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error('Document unavailable. Check your admin or vault session.');
   const type=response.headers.get('content-type')||'';
   if(!type.startsWith('image/')&&!type.includes('application/pdf'))throw new Error('Unable to preview this document.');
   const blob=await response.blob();if(controller.signal.aborted)return;
   objectUrl=URL.createObjectURL(blob);setPrivateUrl(objectUrl);
  }).catch(e=>{if(!controller.signal.aborted)setPreviewError(e.message);});
  return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[privateDocument,url]);
 const src=privateDocument?privateUrl:url;
 const change=i=>{setIndex(i);setZoom(100);setPreviewError('');setReady(false);};
 return <Popup title={title||'Document preview'} variant="document" className={expanded?'popup-expanded':''} onClose={onClose}>
  <PopupHeader title={title||'Document preview'} subtitle={privateDocument?'Private, authorized document':'Document preview'} icon={privateDocument?ShieldCheck:FileText} onClose={onClose}>
   <button type="button" className="popup-icon popup-expand" onClick={()=>setExpanded(v=>!v)} aria-label={expanded?'Restore viewer size':'Expand viewer'}>{expanded?<Minimize2 size={19}/>:<Maximize2 size={19}/>}</button>
  </PopupHeader>
  {documents.length>1&&<div className="document-tabs popup-document-tabs" aria-label="Available documents">{documents.map((d,i)=><button type="button" key={d.id||d.file+i} aria-pressed={index===i} className={index===i?'active':''} onClick={()=>change(i)}>{d.mime?.startsWith('image/')?<ImageIcon size={16}/>:<FileText size={16}/>}<span>{d.title}</span></button>)}</div>}
  <div className="document-scroll">
  {doc?<><div className="document-toolbar popup-document-toolbar">
   <div className="document-current"><strong>{doc.title||title}</strong><small>{isImage?'Image document':'PDF document'} {documents.length>1?' · '+(index+1)+' of '+documents.length:''}</small></div>
   <div className="document-toolbar-actions">
    {isImage&&<div className="popup-zoom"><button className="popup-icon" type="button" disabled={zoom<=50} onClick={()=>setZoom(v=>Math.max(50,v-25))} aria-label="Zoom out"><ZoomOut size={17}/></button><button type="button" className="popup-button secondary zoom-reset" onClick={()=>setZoom(100)} aria-label="Reset image zoom">{zoom}%</button><button className="popup-icon" type="button" disabled={zoom>=200} onClick={()=>setZoom(v=>Math.min(200,v+25))} aria-label="Zoom in"><ZoomIn size={17}/></button></div>}
    {!privateDocument&&<a className="popup-button secondary" href={fileUrl(doc.file,'preview')} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open</a>}
    <a className="popup-button primary" href={fileUrl(doc.file,'download')} download><Download size={17}/> Download</a>
   </div>
  </div>
  <div className={'popup-document-preview '+(isImage?'is-image':'is-pdf')}>
   {previewError?<div className="popup-empty" role="alert"><AlertCircle size={32}/><h3>Preview unavailable</h3><p>{previewError}</p></div>:!src?<div className="popup-empty" role="status"><LoaderCircle className="spin" size={31}/><p>Loading document…</p></div>:isImage?<div className="document-image-stage" style={{minWidth:zoom>100?zoom+'%':'100%'}}>{!ready&&<span className="popup-loading" role="status"><LoaderCircle className="spin" size={22}/> Loading image…</span>}<img src={src} alt={doc.title||title} style={{width:Math.min(zoom,100)+'%'}} onLoad={()=>setReady(true)} onError={()=>setPreviewError('Image could not load. Try the download button.')}/></div>:<><iframe key={src} title={(doc.title||title)+' PDF preview'} src={src+'#view=FitH'} referrerPolicy="no-referrer" onLoad={()=>setReady(true)}/>{!ready&&<span className="popup-loading" role="status"><LoaderCircle className="spin" size={20}/> Loading PDF…</span>}</>}
  </div>
  <p className="popup-document-help">{privateDocument?'Only an authorized admin can retrieve this file. Downloading creates a copy on your device.':'If your browser cannot display the PDF, use Open or Download.'}</p>
  </>:<div className="popup-empty"><FileText size={40}/><h3>No documents available</h3><p>Documents will appear here when they are published.</p></div>}
  </div>
  {documents.length>1&&<footer className="popup-document-footer"><button type="button" className="popup-button secondary" disabled={index===0} onClick={()=>change(index-1)}><ChevronLeft size={17}/> Previous</button><span>{index+1} / {documents.length}</span><button type="button" className="popup-button secondary" disabled={index===documents.length-1} onClick={()=>change(index+1)}>Next <ChevronRight size={17}/></button></footer>}
 </Popup>;
}
