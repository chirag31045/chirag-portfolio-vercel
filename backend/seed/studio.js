export const sectionIds=['home','about','skills','experience','templates','education','studio','blog','contact'];
export const features={
 twin:'Ask Chirag',match:'Recruiter job match',voice:'Voice assistant',search:'Smart search',project:'Project explainer',resume:'Resume assistant',recommend:'Project recommendations',skill:'Skill analyzer',translate:'Language translation',service:'Service assistant',estimate:'Project estimator',ocr:'Certificate OCR',faq:'FAQ assistant',guide:'Website guide',code:'Code explainer',
 bio:'Bio generator',description:'Project description',resumeaudit:'Resume analyzer',seo:'SEO generator',blog:'Blog writer',email:'Email assistant',message:'Message analyzer',lead:'Lead classifier',caption:'Image caption',alt:'Image alt text',certocr:'Certificate OCR (admin)',theme:'Theme suggestion',summary:'Analytics summary',interview:'Interview generator',knowledge:'Knowledge manager'
};
export const appearance={
 theme:'bento',mode:'dark',brand:'Chirag',logoText:'CK',logo:'',favicon:'',photo:'',primary:'#8b5cf6',secondary:'#22d3ee',darkBg:'#0c1020',lightBg:'#f8fafc',font:'Inter',radius:22,scale:100,layout:'wide',animation:true,speed:100,menu:true,footer:true,themeToggle:true,
 sections:sectionIds.map(id=>({id,label:({home:'Home',about:'About',skills:'Skills',experience:'Projects',templates:'Templates',education:'Education',studio:'AI Studio',blog:'Articles',contact:'Contact'})[id],visible:id!=='blog',nav:id!=='home'})),
 heroButton:"Let's connect",navButton:"Let's talk",footerText:'',customCss:''
};
export const ai={enabled:true,assistant:'Ask Chirag',welcome:'Hi! I am Chirag’s portfolio assistant. Ask me about skills, projects, experience or hiring.',avatar:'',language:'en',initialOpen:false,chatLogging:false,features:Object.fromEntries(Object.keys(features).map(k=>[k,true])),knowledge:[],ollamaModel:'qwen2.5:3b',hourlyRate:500};
export const seo={title:'',description:'',keywords:'',image:''};
export const extras={analytics:true,inbox:true,hr:true,skillmap:true,card:true,github:true,marketplace:true,services:['Portfolio websites','Business websites','Full stack applications','REST API development'],blogs:[],codeSamples:[]};
