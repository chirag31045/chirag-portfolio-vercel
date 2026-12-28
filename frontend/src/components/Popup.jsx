import React,{createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X,CheckCircle2,AlertCircle,Trash2,ShieldCheck,History,LogOut,Info} from 'lucide-react';

// Native top-layer dialog: stays above the sticky navbar, chatbot and admin
// drawer even when a parent has overflow, transform or a custom theme.
const themeRoot=()=>document.querySelector('.admin-shell')||document.querySelector('.site')||document.body;
let locks=0,previousScrollStyles=null;
function lockScroll(){
 const html=document.documentElement,body=document.body;
 if(locks++===0){
  previousScrollStyles={bodyOverflow:body.style.overflow,htmlOverflow:html.style.overflow,scrollBehavior:html.style.scrollBehavior};
  // Stop any smooth navigation still running when a modal opens.
  html.style.scrollBehavior='auto';
  window.scrollTo({top:window.scrollY,left:window.scrollX,behavior:'instant'});
  html.style.overflow='hidden';body.style.overflow='hidden';
 }
 return()=>{if(--locks===0&&previousScrollStyles){body.style.overflow=previousScrollStyles.bodyOverflow;html.style.overflow=previousScrollStyles.htmlOverflow;html.style.scrollBehavior=previousScrollStyles.scrollBehavior;previousScrollStyles=null;}};
}
export function Popup({title,children,onClose,variant='standard',className='',initialFocus='[data-popup-focus]',dismissOutside=true,onKeyDown}){
 const ref=useRef(null),latest=useRef(onClose),outside=useRef(false);
 latest.current=onClose;
 useLayoutEffect(()=>{
  const dialog=ref.current,opener=document.activeElement;
  const root=themeRoot();
  const viewport=()=>{const v=window.visualViewport;dialog.style.setProperty('--popup-vh',(v?.height||window.innerHeight)+'px');dialog.style.setProperty('--popup-vw',(v?.width||window.innerWidth)+'px');dialog.style.setProperty('--popup-top',(v?.offsetTop||0)+'px');dialog.style.setProperty('--popup-left',(v?.offsetLeft||0)+'px');};
  viewport();window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);
  dialog.classList.toggle('popup-no-motion',root.classList.contains('no-motion'));
  const unlock=lockScroll();
  if(!dialog.open)dialog.showModal();
  const focus=dialog.querySelector(initialFocus);
  if(focus)focus.focus({preventScroll:true});
  return()=>{window.visualViewport?.removeEventListener('resize',viewport);window.visualViewport?.removeEventListener('scroll',viewport);window.removeEventListener('resize',viewport);if(dialog.open)dialog.close();unlock();if(opener?.isConnected)opener.focus?.({preventScroll:true});};
 },[]);
 function isOutside(e){const r=e.currentTarget.getBoundingClientRect();return e.target===e.currentTarget&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
 return createPortal(<dialog ref={ref} aria-label={title} aria-modal="true" className={'studio-popup popup-'+variant+' '+className}
  onCancel={e=>{e.preventDefault();latest.current?.();}}
  onPointerDown={e=>{outside.current=isOutside(e);}}
  onClick={e=>{e.stopPropagation();if(dismissOutside&&outside.current&&isOutside(e))latest.current?.();outside.current=false;}}
  onKeyDown={onKeyDown}>
  {children}
 </dialog>,themeRoot());
}
export function PopupHeader({title,subtitle,icon:Icon=Info,onClose,children}){
 return <header className="popup-header"><div className="popup-heading"><span className="popup-heading-icon"><Icon size={23}/></span><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div></div><div className="popup-header-actions">{children}<button type="button" className="popup-icon" onClick={onClose} aria-label={'Close '+title} data-popup-focus><X size={22}/></button></div></header>;
}
const UIContext=createContext(null);
export const useConfirm=()=>useContext(UIContext).confirm;
export const useToast=()=>useContext(UIContext).toast;

export function PopupProvider({children}){
 const [request,setRequest]=useState(null),[notices,setNotices]=useState([]);
 const pending=useRef(null),timers=useRef(new Map()),serial=useRef(0);
 const confirm=useCallback(options=>new Promise(resolve=>{
  pending.current?.(false);
  pending.current=resolve;
  setRequest(typeof options==='string'?{title:'Confirm action',description:options}:options);
 }),[]);
 const settle=useCallback(accepted=>{const resolve=pending.current;pending.current=null;setRequest(null);resolve?.(accepted);},[]);
 const dismiss=useCallback(id=>{clearTimeout(timers.current.get(id));timers.current.delete(id);setNotices(old=>old.filter(x=>x.id!==id));},[]);
 const toast=useCallback((message,type='success')=>{
  const id=++serial.current;
  setNotices(old=>[...old.slice(-2),{id,message,type}]);
  timers.current.set(id,setTimeout(()=>dismiss(id),type==='error'?8000:5000));
 },[dismiss]);
 useEffect(()=>()=>{pending.current?.(false);pending.current=null;timers.current.forEach(clearTimeout);timers.current.clear();},[]);
 const icons={danger:Trash2,privacy:ShieldCheck,restore:History,logout:LogOut,info:Info};
 const ConfirmIcon=request&&icons[request.tone||'info'];
 return <UIContext.Provider value={{confirm,toast}}>
  {children}
  {request&&<Popup title={request.title} variant="confirm" className={'popup-tone-'+(request.tone||'info')} onClose={()=>settle(false)} initialFocus="[data-cancel]">
   <div className="confirm-top"><span className="confirm-symbol">{ConfirmIcon&&<ConfirmIcon size={30}/>}</span><button className="popup-icon" type="button" aria-label="Close confirmation" onClick={()=>settle(false)}><X size={21}/></button></div>
   <div className="confirm-copy"><h2>{request.title}</h2><p>{request.description}</p></div>
   <footer className="confirm-footer"><button type="button" className="popup-button secondary" data-cancel onClick={()=>settle(false)}>{request.cancelLabel||'Cancel'}</button><button type="button" className="popup-button primary" onClick={()=>settle(true)}>{request.confirmLabel||'Confirm'}</button></footer>
  </Popup>}
  {notices.length>0&&createPortal(<div className="popup-toasts" aria-live="polite" aria-atomic="false">{notices.map(n=><div className={'popup-toast '+n.type} key={n.id} role={n.type==='error'?'alert':'status'}><span className="toast-symbol">{n.type==='error'?<AlertCircle size={22}/>:n.type==='info'?<Info size={22}/>:<CheckCircle2 size={22}/>}</span><div><strong>{n.type==='error'?'Something needs attention':n.type==='info'?'Notice':'Success'}</strong><p>{n.message}</p></div><button type="button" onClick={()=>dismiss(n.id)} aria-label="Dismiss notification"><X size={17}/></button></div>)}</div>,themeRoot())}
 </UIContext.Provider>;
}
