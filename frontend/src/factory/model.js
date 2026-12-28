import {themes,themeById} from '../studio/themes.js';
import {paletteVars} from '../studio/appearance.js';
import {esc} from '../next/utils.js';
export const sections={about:'About',skills:'Skills',projects:'Projects',experience:'Experience',education:'Education',services:'Services',certificates:'Certificates',custom:'Custom sections',contact:'Contact'};
export const collections={
 skills:[['name','Skill / category'],['details','Details','textarea']],
 projects:[['title','Project title'],['description','Description','textarea'],['stack','Skills / technologies'],['image','Image URL','url'],['live','Live project URL','url'],['repository','Repository URL','url']],
 experience:[['title','Position'],['organization','Organization'],['period','Dates / duration'],['description','Description','textarea']],
 education:[['title','Degree / qualification'],['organization','Institute'],['period','Dates'],['description','Description','textarea']],
 services:[['title','Service'],['description','Description','textarea']],
 certificates:[['title','Certificate'],['organization','Issuer'],['period','Date'],['url','Certificate URL','url']],
 social:[['label','Link label'],['url','Full URL','url']],
 custom:[['title','Section title'],['description','Content','textarea'],['label','Link label'],['url','Link URL','url']]
};
export const presetDesign=id=>{const t=themeById(id);return {theme:t.id,mode:t.mode==='dark'?'dark':'light',layout:t.composition==='center'||t.layout==='stacked'?'centered':t.composition==='reverse'?'reverse':'split',primary:t.primary,secondary:t.secondary,darkBg:t.darkBg,lightBg:t.lightBg,font:t.font,radius:t.radius};};
export const emptyPortfolio=()=>({name:'',role:'',brand:'',location:'',headline:'',intro:'',about:'',availability:'',email:'',phone:'',logo:'',photo:'',resume:'',seoTitle:'',seoDescription:'',...Object.fromEntries(Object.keys(collections).map(k=>[k,[]])),sections:Object.fromEntries(Object.keys(sections).map(k=>[k,true])),design:presetDesign('bento')});
export const newPortfolioItem=kind=>Object.fromEntries(collections[kind].map(([k])=>[k,'']));
export const slugify=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'');
export function safeUrl(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
export const publicPath=slug=>'/portfolio/'+encodeURIComponent(slug);
export function introduction(p){return [p.name&&p.role?'I am '+p.name+', '+p.role+'.':p.name?'I am '+p.name+'.':'',p.location?'Based in '+p.location+'.':'',p.skills.length?'My skills include '+p.skills.map(x=>x.name).filter(Boolean).slice(0,8).join(', ')+'.':''].filter(Boolean).join(' ');}
const safeColor=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
const fontMap={Inter:'system-ui, sans-serif',System:'system-ui, sans-serif',Serif:'Georgia, serif',Mono:'Consolas, monospace',Rounded:'Trebuchet MS, sans-serif',Slab:'Rockwell, Georgia, serif',Condensed:'Arial Narrow, sans-serif',Classic:'Palatino, Georgia, serif',Code:'Consolas, monospace',Humanist:'Verdana, sans-serif'};
const link=(url,label,cls='pf-link')=>safeUrl(url)?'<a class="'+cls+'" href="'+esc(safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' <span aria-hidden="true">↗</span></a>':'';
const image=(url,alt,cls)=>safeUrl(url)?'<img class="'+cls+'" src="'+esc(safeUrl(url))+'" alt="'+esc(alt)+'" loading="lazy" referrerpolicy="no-referrer">':'';
const para=v=>v?'<p>'+esc(v)+'</p>':'';
const rows=v=>Array.isArray(v)?v:[];
const badge=v=>v?'<span class="pf-chip">'+esc(v)+'</span>':'';
const header=(title,detail='')=>'<div class="pf-section-head"><h2>'+esc(title)+'</h2>'+para(detail)+'</div>';
const chunks=(x,field)=>String(x[field]||'').split(',').map(v=>v.trim()).filter(Boolean);
const period=(r)=>[r.organization,r.period].filter(Boolean).join(' · ');
const initials=n=>String(n||'Portfolio').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'P';
const safeMail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'')?'mailto:'+encodeURIComponent(v).replace('%40','@'):'';
const safePhone=v=>/^[+0-9 ()-]{5,40}$/.test(v||'')?'tel:'+v.replace(/[^+0-9]/g,''):'';
export function titleOf(p){return p.seoTitle||[p.name,p.role].filter(Boolean).join(' | ')||'Portfolio'}
export function descriptionOf(p){return p.seoDescription||p.intro||p.about||p.role||''}
// Every user supplied scalar is escaped; URLs, colors, layout and class names
// are separately allowlisted. The same markup powers preview, live and export.
export function portfolioMarkup(raw){
 const p={...emptyPortfolio(),...raw};
 const def=presetDesign(p.design?.theme),d={...def,...p.design};
 d.primary=safeColor(d.primary,def.primary);d.secondary=safeColor(d.secondary,def.secondary);d.darkBg=safeColor(d.darkBg,def.darkBg);d.lightBg=safeColor(d.lightBg,def.lightBg);
 const dark=d.mode==='dark',palette=paletteVars(d,dark),bg=palette['--bg'],theme=themeById(d.theme);
 const layout=['split','centered','reverse'].includes(d.layout)?d.layout:'split';
 const css=Object.entries({...palette,'--pf-ink':dark?'#f5f7ff':'#172033','--pf-muted':dark?'#b4bdd3':'#536176','--pf-panel':dark?'color-mix(in srgb,'+bg+' 86%,white)':'#ffffff','--pf-line':dark?'color-mix(in srgb,'+bg+' 73%,white)':'color-mix(in srgb,'+bg+' 73%,#8796ad)','--pf-font':fontMap[d.font]||fontMap.System,'--pf-radius':(Number.isInteger(d.radius)?Math.max(0,Math.min(40,d.radius)):16)+'px'}).map(([k,v])=>k+':'+v).join(';');
 const has={about:!!p.about,skills:rows(p.skills).length,projects:rows(p.projects).length,experience:rows(p.experience).length,education:rows(p.education).length,services:rows(p.services).length,certificates:rows(p.certificates).length,custom:rows(p.custom).length,contact:!!(p.email||p.phone||rows(p.social).some(x=>safeUrl(x.url)))};
 const active=k=>p.sections?.[k]!==false&&has[k];
 const menu=Object.keys(sections).filter(active).map(k=>'<a href="#pf-'+k+'">'+esc(sections[k])+'</a>').join('');
 const resume=link(p.resume,'View resume','pf-btn pf-btn-outline');
 const socials=rows(p.social).map(r=>link(r.url,r.label||'Social profile')).join('');
 const contact=active('contact')?'<a class="pf-btn" href="#pf-contact">Get in touch <span aria-hidden="true">↗</span></a>':'';
 const logo=image(p.logo,'','pf-logo-image')||esc(initials(p.name));
 const photo=image(p.photo,p.name,'pf-portrait')||'<div class="pf-initials" aria-hidden="true">'+esc(initials(p.name))+'</div>';
 const grid=(k,content)=>active(k)?'<section id="pf-'+k+'" class="pf-section">'+header(sections[k])+'<div class="pf-grid">'+content+'</div></section>':'';
 const cards=(k,fn)=>rows(p[k]).map(fn).join('');
 const timeline=k=>active(k)?'<section id="pf-'+k+'" class="pf-section">'+header(sections[k])+'<div class="pf-timeline">'+cards(k,r=>'<article class="pf-timeline-item"><h3>'+esc(r.title)+'</h3><small>'+esc(period(r))+'</small>'+para(r.description)+'</article>')+'</div></section>':'';
 const mail=safeMail(p.email),phone=safePhone(p.phone);
 return '<div class="pf-site pf-'+layout+' pf-family-'+theme.category.toLowerCase()+' pf-pattern-'+theme.pattern+'" style="'+esc(css)+'">'+
 '<header class="pf-nav"><div class="pf-wrap pf-nav-inner"><a class="pf-brand" href="#pf-top"><span class="pf-logo">'+logo+'</span><span>'+esc(p.brand||p.name||'Portfolio')+'</span></a><nav class="pf-links" aria-label="Portfolio navigation">'+menu+'</nav><details class="pf-mobile-nav"><summary aria-label="Open navigation">Menu</summary><nav aria-label="Mobile navigation">'+menu+resume+'</nav></details></div></header>'+
 '<main id="pf-top" class="pf-wrap"><section class="pf-hero"><div class="pf-hero-copy">'+(p.availability?'<div class="pf-availability"><i></i>'+esc(p.availability)+'</div>':'')+'<p class="pf-eyebrow">'+esc(p.role||'Professional portfolio')+'</p><h1>'+esc(p.name||'Your name')+'</h1>'+(p.headline?'<h2>'+esc(p.headline)+'</h2>':'')+para(p.intro)+(p.location?'<small class="pf-location">'+esc(p.location)+'</small>':'')+'<div class="pf-actions">'+contact+resume+'</div></div><aside class="pf-profile-card">'+photo+'<div><strong>'+esc(p.name||'Your name')+'</strong><p>'+esc(p.role||'Your role')+'</p>'+(p.location?'<small>'+esc(p.location)+'</small>':'')+'</div>'+(active('contact')&&socials?'<div class="pf-social">'+socials+'</div>':'')+'</aside></section>'+
 (active('about')?'<section class="pf-section" id="pf-about">'+header('About me')+'<article class="pf-card pf-about">'+para(p.about)+'</article></section>':'')+
 grid('skills',cards('skills',r=>'<article class="pf-card"><h3>'+esc(r.name)+'</h3>'+para(r.details)+'</article>'))+
 grid('projects',cards('projects',r=>'<article class="pf-card pf-project">'+image(r.image,r.title,'pf-project-image')+'<div><h3>'+esc(r.title)+'</h3>'+para(r.description)+'<div class="pf-tags">'+chunks(r,'stack').map(badge).join('')+'</div><div class="pf-actions">'+link(r.live,'Live project')+link(r.repository,'Repository')+'</div></div></article>'))+
 timeline('experience')+timeline('education')+
 grid('services',cards('services',r=>'<article class="pf-card"><h3>'+esc(r.title)+'</h3>'+para(r.description)+'</article>'))+
 grid('certificates',cards('certificates',r=>'<article class="pf-card"><h3>'+esc(r.title)+'</h3>'+para(period(r))+link(r.url,'View certificate')+'</article>'))+
 (active('custom')?'<section id="pf-custom" class="pf-section pf-custom">'+cards('custom',r=>'<article class="pf-card">'+header(r.title)+para(r.description)+link(r.url,r.label||'Learn more')+'</article>')+'</section>':'')+
 (active('contact')?'<section id="pf-contact" class="pf-section pf-contact">'+header('Let’s connect')+'<div class="pf-contact-links">'+(mail?'<a href="'+esc(mail)+'"><small>Email</small><strong>'+esc(p.email)+'</strong></a>':'')+(phone?'<a href="'+esc(phone)+'"><small>Phone</small><strong>'+esc(p.phone)+'</strong></a>':'')+socials+'</div></section>':'')+
 '</main><footer class="pf-footer"><div class="pf-wrap"><strong>'+esc(p.name||'Portfolio')+'</strong><span>'+esc(p.role||'')+'</span><a href="#pf-top">Back to top ↑</a></div></footer></div>';
}
export function portfolioDocument(p,css){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(titleOf(p))+'</title><meta name="description" content="'+esc(descriptionOf(p))+'"><style>html{scroll-behavior:smooth}body{margin:0}'+css+'</style></head><body>'+portfolioMarkup(p)+'</body></html>'}
