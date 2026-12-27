import {appearance} from './config.js';
export function styleVars(a,dark){
 return {'--accent':a.primary,'--accent2':a.secondary,'--bg':dark?a.darkBg:a.lightBg,'--studio-radius':a.radius+'px','--studio-scale':a.scale/100,'--studio-speed':a.speed/100,'--studio-font':({Inter:'Inter, system-ui, sans-serif',System:'system-ui, sans-serif',Serif:'Georgia, serif',Mono:'"DM Mono", monospace'})[a.font]};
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
