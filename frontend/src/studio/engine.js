import {api} from '../api.js';
export const publicKeys=['twin','match','voice','search','project','resume','recommend','skill','translate','service','estimate','ocr','faq','guide','code'];
export const adminKeys=['bio','description','resumeaudit','seo','blog','email','message','lead','caption','alt','certocr','theme','summary','interview','knowledge'];
export const allSkills=d=>[...new Set([...Object.values(d.skills||{}).flat(),...(d.projects||[]).filter(p=>p.published!==false).flatMap(p=>p.tags||[])])];
const normalize=s=>String(s||'').toLowerCase().replace(/react\.?js/g,'react').replace(/node\.?js/g,'node').replace(/express\.?js/g,'express').replace(/\s*\(basic\)/g,'').trim();
const tokens=s=>normalize(s).match(/[\p{L}\p{N}+#.]+/gu)||[];
const clean=s=>String(s||'').trim();
const overlap=(a,b)=>{const x=new Set(tokens(a)),y=new Set(tokens(b));return [...x].filter(t=>y.has(t)&&t.length>1).length};
const contains=(hay,needle)=>{const a=normalize(hay),b=normalize(needle);return new RegExp('(^|[^a-z0-9+#])'+b.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^a-z0-9+#])','i').test(a)};
export function rankedProjects(d,query){
 const all=[...(d.projects||[]).filter(p=>p.published!==false),...(d.templates||[]).filter(p=>p.published!==false)];
 return all.map(p=>({...p,score:overlap(query,[p.title,p.description,...(p.tags||[])].join(' '))+2*(p.tags||[]).filter(t=>contains(query,t)).length})).filter(p=>!query.trim()||p.score>0).sort((a,b)=>b.score-a.score);
}
const skillCatalog=['React','Node.js','Express.js','MongoDB','JavaScript','TypeScript','HTML','CSS','Angular','Vue','Java','Spring Boot','MySQL','PostgreSQL','Python','Django','Docker','Kubernetes','AWS','Azure','Git','REST APIs','GraphQL','Redis','Next.js','Tailwind CSS','SQL','Testing','Jest','CI/CD','Linux','PHP','Laravel','C++','Firebase','Cloudinary','Razorpay'];
export function matchJob(d,query){
 const known=allSkills(d);const requested=[...new Map([...skillCatalog,...known].filter(s=>contains(query,s)).map(s=>[normalize(s),s])).values()];
 const matched=requested.filter(s=>known.some(k=>normalize(k)===normalize(s)));
 const missing=requested.filter(s=>!matched.includes(s));
 return {requested,matched,missing,score:requested.length?Math.round(100*matched.length/requested.length):null};
}
export function knowledgeEntries(d){
 const {profile:p,experience:e,about:a,hero:h}=d;
 return [
 {title:'Profile & background',text:[p.name,p.role,p.location,a.first,a.second].join(' · '),section:'about',terms:'name profile who about developer परिचय नाम'},
 {title:'Technical skills',text:allSkills(d).join(', '),section:'skills',terms:'skills technology stack language framework database programming technical स्किल तकनीक'},
 {title:'Experience',text:[e.title,e.description,e.stack].join(' · '),section:'experience',terms:'work experience internship company years months job अनुभव काम'},
 {title:'Availability',text:h.availability,section:'contact',terms:'available hire hiring job joining role salary notice availability नौकरी भर्ती'},
 {title:'Education',text:(d.education||[]).map(x=>[x.degree,x.school,x.year].join(' · ')).join('\n'),section:'education',terms:'education degree college qualification MCA BCA school पढ़ाई शिक्षा'},
 {title:'Resume',text:d.resume?.file?'The published resume can be viewed and downloaded from the Home or Contact section. '+[p.role,e.title,e.description].join(' · '):'No resume is currently published.',section:'home',terms:'resume cv download pdf résumé रिज्यूमे'},
 {title:'Contact',text:[p.email,p.phone,p.location].join(' · '),section:'contact',terms:'contact email phone whatsapp connect location contact संपर्क फोन'},
 {title:'Certificate',text:d.certificate.title+' · '+d.certificate.description,section:'education',terms:'certificate certification course training प्रमाणपत्र'},
 ...(d.projects||[]).filter(p=>p.published!==false).map(p=>({title:p.title,text:p.description+'\nTech: '+(p.tags||[]).join(', '),section:'experience',terms:'project architecture features build code '+p.title+' '+(p.tags||[]).join(' ')})),
 ...(d.templates||[]).filter(p=>p.published!==false).map(p=>({title:p.title,text:p.description,section:'templates',terms:'template marketplace '+p.title})),
 ...(d.ai?.knowledge||[]).map(q=>({title:q.question,text:q.answer,section:'studio',terms:q.question})),
 ...(d.extras?.codeSamples||[]).map(c=>({title:c.title,text:c.explanation,section:'studio',terms:'code '+c.title+' '+c.language}))
 ];
}
export function searchLocal(d,query){
 return knowledgeEntries(d).map(x=>({...x,score:3*overlap(x.title+' '+x.terms,query)+overlap(x.text,query)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
}
export function ask(d,q,lang='en'){
 if(/^(hi|hey|hello|namaste|नमस्ते)[!. ]*$/i.test(q))return {text:d.ai.welcome,section:null};
 const faqs=(d.ai.knowledge||[]).map(f=>({...f,score:overlap(f.question,q)})).sort((a,b)=>b.score-a.score);
 if(faqs[0]?.score>=2||normalize(faqs[0]?.question)===normalize(q))return {text:faqs[0].answer,section:'studio'};
 if(/password|aadhaar|\bpan\b|private|secret|token|पासवर्ड|आधार/i.test(q))return {text:lang==='hi'?'मैं निजी दस्तावेज़ या credentials साझा नहीं कर सकता।':'I only use published portfolio information. I cannot access private documents or credentials.',section:null};
 if(/projects|परियोजना|प्रोजेक्ट/i.test(q)&&!rankedProjects(d,q).length)return {text:d.projects.map(p=>p.title+' — '+p.description).join('\n\n')||'No projects published.',section:'experience'};
 const found=searchLocal(d,q);
 if(!found.length)return {text:lang==='hi'?'यह जानकारी पोर्टफोलियो में नहीं मिली। कृपया skills, projects, experience या contact के बारे में पूछें।':'I couldn’t find this in the portfolio. Try skills, projects, experience, resume or contact.',section:null};
 return {text:found[0].text,section:found[0].section,title:found[0].title};
}
export function leadClass(text){
 if(/\b(spam|casino|crypto|lottery|guaranteed money)\b/i.test(text))return 'Possible spam — review manually';
 if(/\b(hiring|recruit|interview|job|vacancy|resume|position|candidate|salary)\b/i.test(text))return 'Recruiter / hiring';
 if(/\b(website|budget|quote|client|develop|project|application|price)\b/i.test(text))return 'Potential client';
 return 'General inquiry — review manually';
}
export function auditResume(text,d){
 const a=[];if(!/\b(experience|internship)\b/i.test(text))a.push('Add an experience / internship section.');
 if(!/\b(projects?|portfolio)\b/i.test(text))a.push('Add projects with evidence of your contribution.');
 if(!/\b(skills?|technologies)\b/i.test(text))a.push('Add a clearly labeled technical skills section.');
 if(!/\b(education|degree|mca|bca)\b/i.test(text))a.push('Add education and graduation year.');
 if(!/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text))a.push('Include a professional contact email.');
 if(!/\b\d+\s*(%|months?|users?|features?|projects?)\b/i.test(text))a.push('Include verified measurable achievements where possible.');
 return ['Checklist-based resume review (not an ATS prediction):',...a.length?a:['Core sections detected. Review clarity, accuracy and relevance.'],'Portfolio skills detected: '+allSkills(d).filter(x=>contains(text,x)).join(', ')].join('\n');
}
export function draftTool(key,input,d,stats=[]){
 const p=d.profile,e=d.experience,s=allSkills(d),v=clean(input);
 switch(key){
 case 'bio':return p.name+' is a '+p.role+' based in '+p.location+'. '+d.about.first+' '+d.about.second+(v?'\nFocus: '+v:'');
 case 'description':{const found=rankedProjects(d,v)[0];return found?found.title+'\n'+found.description+'\nTechnology: '+found.tags.join(', '):v+'\nOverview: [problem solved]\nKey features: [verified features]\nStack: [technologies]\nOutcome: [verified result]';}
 case 'resumeaudit':return auditResume(v,d);
 case 'seo':return (v||p.name+' | '+p.role)+'\n'+p.name+' — '+p.role+' in '+p.location+'. Explore projects, experience and skills.\n'+[p.role,p.location,...s.slice(0,10)].join(', ');
 case 'blog':return '# '+(v||'Building a full stack application')+'\n\nA practical introduction\nExplain the problem and desired outcome.\n\nImplementation\n1. Define requirements and data model.\n2. Build and validate the API.\n3. Create a responsive frontend.\n4. Test error handling, accessibility and deployment.\n\nNext steps\nAdd examples from your own project and verified results before publishing.';
 case 'email':return 'Hello,\n\nThank you for reaching out'+(v?' regarding your message':'')+'. I would be happy to discuss the opportunity and share relevant details. Please let me know the next steps and a convenient time.\n\nRegards,\n'+p.name;
 case 'message':return leadClass(v)+'\nSummary: '+(v.split(/(?<=[.!?])\s+/).slice(0,2).join(' ').slice(0,450)||'Enter a message.')+'\nSuggested action: review the original message before replying.';
 case 'lead':return leadClass(v);
 case 'caption':return v?'Image description draft: '+v+'.':'Describe the visible image or use the optional image model. Never invent image details.';
 case 'alt':return v?v.slice(0,160):'Enter a concise description of the visible image, or use the local image model.';
 case 'theme':return /green|nature|हरा/i.test(v)?'#059669\n#84cc16\n#071b15':'#8b5cf6\n#22d3ee\n#0c1020';
 case 'summary':{const totals={};for(const day of stats)for(const [k,n] of Object.entries(day))if(k!=='day')totals[k]=(totals[k]||0)+n;return 'Recorded events (not unique visitors)\n'+Object.entries(totals).map(([k,n])=>k+': '+n).join('\n')+'\nReview resume and contact engagement alongside visits.';}
 case 'interview':return (v?v.split(',').map(x=>x.trim()).filter(Boolean):s.slice(0,5)).map(x=>'• Explain '+x+' and how you used it.\n• How would you test and debug '+x+' in a real project?').join('\n\n');
 case 'knowledge':return v?('Question: '+v+'\nAnswer: '+ask(d,v).text):'Enter a question to draft a knowledge-base answer.';
 default:return 'Use browser OCR to extract text from an image.';
 }
}
let models={};
async function pipeline(task,model,progress){
 const key=task+':'+model;
 if(!models[key])models[key]=(async()=>{const {pipeline}=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');return pipeline(task,model,{device:'wasm',dtype:'q8',progress_callback:x=>progress?.(x.status==='progress'?'Downloading model '+Math.round(x.progress||0)+'%':x.status)});})().catch(e=>{delete models[key];throw e});
 return models[key];
}
export async function semanticSearch(d,q,progress){
 const pipe=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',progress);const entries=knowledgeEntries(d);
 const embeddings=await pipe([q,...entries.map(x=>x.title+' '+x.text.slice(0,1200))],{pooling:'mean',normalize:true});const [query,...vectors]=embeddings.tolist();
 return entries.map((x,i)=>({...x,score:vectors[i].reduce((a,n,j)=>a+n*query[j],0)})).sort((a,b)=>b.score-a.score).slice(0,5);
}
export async function captionImage(file,progress){
 const pipe=await pipeline('image-to-text','Xenova/vit-gpt2-image-captioning',progress);
 const url=URL.createObjectURL(file);try{const result=await pipe(url);return result[0].generated_text;}finally{URL.revokeObjectURL(url)}
}
export async function readImage(file,lang='eng',progress){
 if(!file||!file.type.startsWith('image/')||file.size>10*1024*1024)throw new Error('Select an image under 10 MB.');
 progress?.('Loading OCR engine…');
 const {createWorker}=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js');
 const w=await createWorker(lang,1,{logger:m=>progress?.(m.status+' '+Math.round((m.progress||0)*100)+'%')});
 try{return (await w.recognize(file)).data.text;}finally{await w.terminate();}
}
export async function readPdf(file,progress){
 if(!file||file.type!=='application/pdf'||file.size>10*1024*1024)throw new Error('Select a PDF under 10 MB.');
 progress?.('Loading PDF reader…');const pdfjs=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';
 const doc=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;try{let text='';for(let i=1;i<=Math.min(30,doc.numPages);i++){const page=await doc.getPage(i);text+=(await page.getTextContent()).items.map(x=>x.str||'').join(' ')+'\n';}return text;}finally{await doc.destroy()}
}
export async function translate(text,sourceLanguage,targetLanguage){
 if(!globalThis.Translator)throw new Error('Browser on-device translation is unavailable. Try a supported Chromium browser; the Hindi/English FAQ assistant is still usable.');
 const state=await Translator.availability({sourceLanguage,targetLanguage});if(state==='unavailable')throw new Error('This language pair is not available on this browser.');
 const tr=await Translator.create({sourceLanguage,targetLanguage});try{return await tr.translate(text)}finally{tr.destroy?.()}
}
export async function ollama(prompt,model){
 const result=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,prompt,stream:false}),signal:AbortSignal.timeout(90000)});
 if(!result.ok)throw new Error('Local Ollama model is unavailable. Check configuration.');
 return (await result.json()).response;
}
export function track(d,event){if(d.extras?.analytics&&navigator.doNotTrack!=='1'&&!new URLSearchParams(location.search).has('studioPreview'))api('/analytics',{method:'POST',body:JSON.stringify({event}),keepalive:true}).catch(()=>{});}
