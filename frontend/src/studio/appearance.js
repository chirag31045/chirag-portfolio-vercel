import {themeById} from './themes.js';
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const luminance=color=>rgb(color).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const [lo,hi]=[luminance(a),luminance(b)].sort((x,y)=>x-y);return (hi+.05)/(lo+.05)};
export function paletteVars(a,dark){
 const bg=dark?a.darkBg:a.lightBg;
 const ink=dark?'#f3f6ff':'#172033';
 const readable=c=>{if(contrast(c,bg)>=4.5)return c;const start=rgb(c),end=rgb(ink);for(let n=.05;n<=1.001;n+=.05){const next='#'+start.map((v,i)=>Math.round(v+(end[i]-v)*Math.min(n,1)).toString(16).padStart(2,'0')).join('');if(contrast(next,bg)>=4.5)return next;}return ink;};
 return {'--accent':a.primary,'--accent2':a.secondary,'--bg':bg,'--theme-label':readable(a.primary),'--theme-label2':readable(a.secondary),'--theme-button-ink':contrast(a.primary,'#ffffff')>=contrast(a.primary,'#090c15')?'#ffffff':'#090c15'};
}
export function themeClasses(a){const t=themeById(a.theme);return 'theme-'+t.id+' skin-'+t.category.toLowerCase()+' pattern-'+t.pattern+' composition-'+t.composition+(['bento','minimal','futuristic','terminal'].includes(t.id)?' skin-legacy':' skin-expanded');}
export function styleVars(a,dark){
 return {...paletteVars(a,dark),'--studio-radius':a.radius+'px','--studio-scale':a.scale/100,'--studio-speed':a.speed/100,'--studio-font':({Inter:'Inter, system-ui, sans-serif',System:'system-ui, sans-serif',Serif:'Georgia, serif',Mono:'"DM Mono", monospace',Rounded:'"Trebuchet MS", system-ui, sans-serif',Slab:'Rockwell, Georgia, serif',Condensed:'"Arial Narrow", Arial, sans-serif',Classic:'palatino, "Book Antiqua", Georgia, serif',Code:'Consolas, "Courier New", monospace',Humanist:'Verdana, Geneva, sans-serif'})[a.font]};
}
export function scopeCss(value){
 // Mirror the server restriction for unsaved preview. Never insert markup.
 if(typeof value!=='string'||/[<@\\]/.test(value)||/url\s*\(|expression\s*\(|\/\*/i.test(value))return '';
 const allowed=/^(color|background-color|border-color|border-radius|border-width|border-style|font-size|font-weight|letter-spacing|line-height|padding(?:-(?:top|bottom|left|right))?|margin(?:-(?:top|bottom|left|right))?|gap|text-align|opacity|box-shadow|text-transform)$/;
 return Array.from(value.matchAll(/([^{}]+)\{([^{}]*)\}/g)).flatMap(m=>{
 const selectors=m[1].trim().split(',').map(x=>x.trim());if(selectors.some(s=>!/^\.[a-z][\w-]*(?:[ >]+\.[a-z][\w-]*)*(?::(?:hover|focus-visible))?$/i.test(s)))return [];
 const rules=m[2].split(';').filter(x=>{const i=x.indexOf(':');return i>0&&allowed.test(x.slice(0,i).trim())&&/^[#\w\s.,%()+/-]+$/.test(x.slice(i+1).trim())});
 return [selectors.map(s=>'.site '+s).join(',')+'{'+rules.join(';')+'}'];
 }).join('\n')
}
export function visibleSections(data){return data.appearance.sections.filter(s=>s.visible&&(s.id!=='templates'||data.extras.marketplace&&data.templates.length>0)&&(s.id!=='blog'||data.extras.blogs.some(b=>b.published)));}
