import React,{useState,useRef} from 'react';
import {Image,ChevronLeft,ChevronRight,Maximize2,Minimize2,LoaderCircle,AlertCircle,ExternalLink} from 'lucide-react';
import {Popup,PopupHeader} from './Popup.jsx';
export default function GalleryViewer({title,images,index=0,onClose}){
 const [active,setActive]=useState(index),[expanded,setExpanded]=useState(false),[state,setState]=useState('loading');
 const touch=useRef(null);
 const change=delta=>{setState('loading');setActive(i=>(i+delta+images.length)%images.length);};
 if(!images.length)return null;
 return <Popup title={title+' screenshots'} variant="gallery" className={expanded?'popup-expanded':''} onClose={onClose} onKeyDown={e=>{if(images.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowLeft'?-1:1)}}}>
  <PopupHeader title={title} subtitle={'Project gallery · '+(active+1)+' of '+images.length} icon={Image} onClose={onClose}><button type="button" className="popup-icon popup-expand" aria-label={expanded?'Restore gallery size':'Expand gallery'} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={19}/>:<Maximize2 size={19}/>}</button></PopupHeader>
  <div className="popup-gallery-stage" onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{if(touch.current===null||images.length<2)return;const dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>50)change(dx<0?1:-1);touch.current=null;}}>
   {state==='error'?<div className="popup-empty" role="alert"><AlertCircle size={35}/><h3>Image unavailable</h3><p>Choose another screenshot or try opening the original.</p></div>:<><img key={active+":"+images[active]} src={images[active]} alt={title+' screenshot '+(active+1)} onLoad={()=>setState('ready')} onError={()=>setState('error')}/>{state==='loading'&&<span className="popup-loading"><LoaderCircle className="spin" size={22}/> Loading screenshot…</span>}</>}
   {images.length>1&&<><button className="popup-gallery-arrow prev" aria-label="Previous image" type="button" onClick={()=>change(-1)}><ChevronLeft size={27}/></button><button className="popup-gallery-arrow next" aria-label="Next image" type="button" onClick={()=>change(1)}><ChevronRight size={27}/></button></>}
  </div>
  {images.length>1&&<div className="popup-gallery-thumbs" aria-label="Select screenshot">{images.map((src,i)=><button key={src+i} type="button" className={i===active?'active':''} aria-pressed={i===active} aria-label={'Screenshot '+(i+1)} onClick={()=>{if(i!==active){setState("loading");setActive(i)}}}><img src={src} alt="" loading="lazy"/></button>)}</div>}
  <footer className="popup-gallery-footer"><span>{active+1} / {images.length} {images.length>1?'· Swipe or use arrow keys':''}</span><a href={images[active]} target="_blank" rel="noreferrer" className="popup-button secondary"><ExternalLink size={15}/> Open image</a></footer>
 </Popup>
}
