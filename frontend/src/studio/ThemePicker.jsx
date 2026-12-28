import React,{useMemo,useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Search,Palette,Grid2X2,Sun,Moon,X,SlidersHorizontal,Eye} from 'lucide-react';
import {themes,themeCategories,themeById,applyTheme,filterThemes} from './themes.js';
import {paletteVars,themeClasses} from './appearance.js';
import {Popup,PopupHeader} from '../components/Popup.jsx';

function ThemeArt({theme:t}){
 const dark=t.mode==='dark';
 return <span className={'theme-mini '+themeClasses({theme:t.id})+(dark?' mini-dark':' mini-light')+' mini-'+t.layout} style={{...paletteVars(t,dark),'--mini-radius':Math.min(7,t.radius/4)+'px'}} aria-hidden="true">
  <span className="mini-nav"><b/><span><i/><i/><i/></span><em/></span>
  <span className="mini-hero"><span className="mini-copy"><i/><b/><b/><i/><em/></span><span className="mini-visual"><i/><i/><i/><b/></span></span>
  <span className="mini-stats"><i/><i/><i/></span>
 </span>;
}
function Catalogue({value,onSelect,large=false}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All'),[mode,setMode]=useState('All'),[page,setPage]=useState(0);
 const matches=useMemo(()=>filterThemes(query,category,mode),[query,category,mode]);
 const size=large?15:8,maxPage=Math.max(0,Math.ceil(matches.length/size)-1),current=Math.min(page,maxPage);
 const reset=()=>{setQuery('');setCategory('All');setMode('All');setPage(0)};
 const setFilter=(fn,v)=>{fn(v);setPage(0)};
 return <div className={'theme-catalogue '+(large?'catalogue-large':'')}>
  <div className="theme-search"><Search size={18}/><input aria-label="Search themes" placeholder="Search by name or style…" value={query} onChange={e=>setFilter(setQuery,e.target.value)}/>{query&&<button type="button" aria-label="Clear theme search" onClick={()=>setFilter(setQuery,'')}><X size={15}/></button>}</div>
  <div className="theme-filters">
   <label><span>Style</span><select aria-label="Filter theme category" value={category} onChange={e=>setFilter(setCategory,e.target.value)}><option value="All">All styles</option>{themeCategories.map(c=><option key={c}>{c}</option>)}</select></label>
   <label><span>Mode</span><select aria-label="Filter theme mode" value={mode} onChange={e=>setFilter(setMode,e.target.value)}><option value="All">All modes</option><option value="dark">Dark</option><option value="light">Light</option></select></label>
  </div>
  <div className="theme-results-label"><span aria-live="polite">{matches.length} of {themes.length} themes</span>{(query||category!=='All'||mode!=='All')&&<button type="button" onClick={reset}>Clear filters</button>}</div>
  {matches.length?<div className="theme-catalog-grid">{matches.slice(current*size,(current+1)*size).map(t=><button type="button" key={t.id} aria-label={'Apply '+t.name+' theme'} aria-pressed={value.theme===t.id} className={'theme-tile '+(value.theme===t.id?'selected':'')} onClick={()=>onSelect(t.id)} title={t.description}>
   <ThemeArt theme={t}/><span className="theme-tile-info"><strong>{t.name}</strong>{value.theme===t.id?<span className="theme-selected-icon"><Check size={15}/></span>:t.mode==='dark'?<Moon size={13}/>:<Sun size={14}/>}</span><span className="theme-tile-description">{t.description}</span><span className="theme-tile-swatches" aria-hidden="true"><i style={{background:t.primary}}/><i style={{background:t.secondary}}/><i style={{background:t.darkBg}}/><i style={{background:t.lightBg}}/></span>
  </button>)}</div>:<div className="theme-empty"><Palette size={30}/><strong>No matching themes</strong><p>Try a different name or style.</p><button type="button" onClick={reset}>Show all themes</button></div>}
  {matches.length>size&&<nav className="theme-pagination" aria-label="Theme pages"><button type="button" aria-label="Previous theme page" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={18}/></button><span>Page {current+1} of {maxPage+1}</span><button type="button" aria-label="Next theme page" disabled={current===maxPage} onClick={()=>setPage(current+1)}><ChevronRight size={18}/></button></nav>}
 </div>;
}
export default function ThemePicker({value,onChange}){
 const [open,setOpen]=useState(false);const selected=themeById(value.theme);
 const select=id=>onChange(applyTheme(value,id));
 return <section className="theme-picker">
  <div className="theme-picker-heading"><div><h2>Choose a design</h2><p>50 editable themes · 10 styles</p></div><button type="button" className="theme-browse" onClick={()=>setOpen(true)}><Grid2X2 size={17}/> Browse all</button></div>
  <div className="theme-current"><ThemeArt theme={{...selected,primary:value.primary,secondary:value.secondary,darkBg:value.darkBg,lightBg:value.lightBg,mode:value.mode==='system'?selected.mode:value.mode,radius:value.radius,layout:value.layout}}/><div><small>Current draft</small><strong>{selected.name}</strong><span>{selected.category} · {selected.description}</span></div><Check size={17}/></div>
  <Catalogue value={value} onSelect={select}/>
  <button type="button" className="theme-jump-preview" onClick={()=>document.querySelector('.studio-preview')?.scrollIntoView({behavior:'smooth',block:'start'})}><Eye size={17}/> View live draft</button>
  <div className="theme-customize-label"><SlidersHorizontal size={17}/><strong>Customize your palette</strong></div>
  <p className="theme-customize-hint">Fine-tune the colors below. Fonts, spacing and layout are in the Layout tab.</p>
  {open&&<Popup title="Browse all 50 themes" variant="standard" className="theme-library-popup" onClose={()=>setOpen(false)}><PopupHeader title="Browse all 50 themes" subtitle="Choose a preset to update the live draft." icon={Palette} onClose={()=>setOpen(false)}/><div className="popup-body theme-library-body"><Catalogue value={value} large onSelect={id=>{select(id);setOpen(false)}}/></div><footer className="theme-library-footer"><span>Branding and portfolio content are kept.</span><button type="button" className="popup-button secondary" onClick={()=>setOpen(false)}>Done</button></footer></Popup>}
 </section>;
}
