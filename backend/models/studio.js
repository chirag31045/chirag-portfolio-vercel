import {themeIds} from '../seed/themeIds.js';
import { HttpError } from '../middleware/http.js';
import {appearance,ai,seo,extras,sectionIds,features} from '../seed/studio.js';
const fail=m=>{throw new HttpError(400,m)};
const object=v=>{if(!v||typeof v!=='object'||Array.isArray(v))fail('Expected an object.');return v};
const text=(v,max=500)=>{if(typeof v!=='string'||v.length>max)fail('Invalid or too-long text.');return v.trim()};
const bool=v=>{if(typeof v!=='boolean')fail('Expected true or false.');return v};
const num=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('Invalid number.');return v};
const choice=(v,items)=>{if(!items.includes(v))fail('Invalid option.');return v};
const color=v=>{if(!/^#[a-f0-9]{6}$/i.test(v))fail('Use a six-digit hex color.');return v};
const image=v=>{v=text(v,2000);if(v&&!/^\/api\/files\/[a-f0-9-]{36}$/.test(v)&&!/^https:\/\//i.test(v))fail('Choose an uploaded image or HTTPS URL.');return v};
const list=(v,fn,max)=>{if(!Array.isArray(v)||v.length>max)fail('Invalid list.');return v.map(fn)};
// Permit only simple, scoped selectors and a narrow set of decorative declarations.
export function safeCss(value){
 const css=text(value,4000);
 if(!css)return '';
 if(/[<@\\]/.test(css)||/url\s*\(|expression\s*\(|\/\*/i.test(css))fail('Custom CSS cannot import resources, contain URLs or at-rules.');
 const props=/^(color|background-color|border-color|border-radius|border-width|border-style|font-size|font-weight|letter-spacing|line-height|padding(?:-(?:top|bottom|left|right))?|margin(?:-(?:top|bottom|left|right))?|gap|text-align|opacity|box-shadow|text-transform)$/;
 let clean='',end=0;
 for(const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  if(css.slice(end,m.index).trim())fail('Invalid custom CSS.');
  const selectors=m[1].trim().split(',').map(x=>x.trim());
  if(selectors.some(s=>!/^\.[a-z][\w-]*(?:[ >]+\.[a-z][\w-]*)*(?::(?:hover|focus-visible))?$/i.test(s)))fail('Use class selectors only, such as .hero-copy.');
  const declarations=m[2].split(';').filter(x=>x.trim()).map(x=>{const i=x.indexOf(':');const prop=x.slice(0,i).trim();const val=x.slice(i+1).trim();if(i<0||!props.test(prop)||!/^[#\w\s.,%()+/-]+$/.test(val))fail('Unsupported CSS property or value.');return prop+':'+val;});
  clean+=selectors.join(',')+'{'+declarations.join(';')+'}';end=m.index+m[0].length;
 }
 if(css.slice(end).trim()||!clean)fail('Invalid custom CSS.');
 return clean;
}
export function validateStudio(key,value){
 const v=object(value);
 if(key==='appearance'){
  const sections=list(v.sections,s=>({id:choice(object(s).id,sectionIds),label:text(s.label,30),visible:bool(s.visible),nav:bool(s.nav)}),sectionIds.length);
  if(sections.length!==sectionIds.length||new Set(sections.map(s=>s.id)).size!==sectionIds.length)fail('Each section must appear exactly once.');
  return {...Object.fromEntries(['brand','logoText','heroButton','navButton','footerText'].map(k=>[k,text(v[k],100)])),theme:choice(v.theme,themeIds),mode:choice(v.mode,['dark','light','system']),font:choice(v.font,['Inter','System','Serif','Mono','Rounded','Slab','Condensed','Classic','Code','Humanist']),layout:choice(v.layout,['wide','compact','stacked']),...Object.fromEntries(['logo','favicon','photo'].map(k=>[k,image(v[k])])),...Object.fromEntries(['primary','secondary','darkBg','lightBg'].map(k=>[k,color(v[k])])),radius:num(v.radius,0,40),scale:num(v.scale,85,120),speed:num(v.speed,50,200),...Object.fromEntries(['animation','menu','footer','themeToggle'].map(k=>[k,bool(v[k])])),sections,customCss:safeCss(v.customCss)};
 }
 if(key==='ai')return {enabled:bool(v.enabled),assistant:text(v.assistant,50),welcome:text(v.welcome,500),avatar:image(v.avatar),language:choice(v.language,['en','hi']),initialOpen:bool(v.initialOpen),chatLogging:bool(v.chatLogging??false),features:Object.fromEntries(Object.keys(features).map(k=>[k,bool(object(v.features)[k])])),knowledge:list(v.knowledge,x=>({question:text(object(x).question,200),answer:text(x.answer,2000)}),60),ollamaModel:text(v.ollamaModel,80),hourlyRate:num(v.hourlyRate,0,100000)};
 if(key==='seo')return {title:text(v.title,120),description:text(v.description,320),keywords:text(v.keywords,300),image:image(v.image)};
 if(key==='extras')return {...Object.fromEntries(['analytics','inbox','hr','skillmap','card','github','marketplace'].map(k=>[k,bool(v[k]??(k==='inbox'))])),services:list(v.services,x=>text(x,120),30),blogs:list(v.blogs,x=>({id:text(object(x).id,100),title:text(x.title,160),body:text(x.body,12000),published:bool(x.published),publishAt:(()=>{const d=text(x.publishAt||'',10);if(d&&!/^\d{4}-\d{2}-\d{2}$/.test(d))fail('Use a publication date.');return d})()}),30),codeSamples:list(v.codeSamples,x=>({title:text(object(x).title,120),language:text(x.language,40),code:text(x.code,5000),explanation:text(x.explanation,2000)}),20)};
 fail('Unknown studio section.');
}
