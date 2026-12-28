export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n)||0);
export const total=r=>(Number(r.amount)||0)*(1+(Number(r.tax)||0)/100);
export const dl=(name,content,type='text/plain')=>{const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
export const csv=(rows,keys)=>[keys.join(','),...rows.map(row=>keys.map(k=>'"'+String(row[k]??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))].join('\r\n');
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function printDocument(title,content){
 const w=window.open('','_blank');if(!w)throw Error('Allow popups to print or save PDF.');
 w.opener=null;w.document.open();w.document.write('<!doctype html><html><head><title>'+esc(title)+'</title><style>body{font:15px/1.6 Arial,sans-serif;color:#172033;max-width:800px;margin:40px auto;padding:24px}h1{border-bottom:2px solid #334155;padding-bottom:16px}pre{white-space:pre-wrap;font:inherit} @media print{body{margin:0;padding:12px}}</style></head><body><h1>'+esc(title)+'</h1><pre>'+esc(content)+'</pre></body></html>');w.document.close();w.focus();w.print();
}
const calEscape=s=>String(s||'').replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;');
export function calendarLinks(r){
 const date=r.date||r.due;if(!date)return null;const start=new Date(date+'T'+(r.time||'10:00')+':00+05:30');if(!Number.isFinite(start.valueOf()))return null;const end=new Date(start.getTime()+3600000);
 const stamp=x=>x.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const title=r.title||[r.company,r.role].filter(Boolean).join(' — ')||r.service||'Portfolio appointment';
 const description=r.notes||r.message||r.description||'';
 const google='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title,dates:stamp(start)+'/'+stamp(end),details:description,ctz:'Asia/Kolkata'});
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Portfolio Studio//EN','BEGIN:VEVENT','UID:'+uid()+'@portfolio','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+calEscape(title),'DESCRIPTION:'+calEscape(description),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
 return {google,ics};
}
export function recordText(r,profile,client){return [profile.name+' | '+profile.role,profile.email,'',r.title,'Client: '+(client?.name||'Not assigned'),r.date?'Date / due: '+r.date:'',r.description||r.content||'',r.amount!==undefined?'Base: '+money(r.amount):'',r.tax!==undefined?'Tax: '+r.tax+'%':'',r.amount!==undefined?'Total: '+money(total(r)):'','Status: '+(r.status||'Draft')].filter(Boolean).join('\n\n')}
