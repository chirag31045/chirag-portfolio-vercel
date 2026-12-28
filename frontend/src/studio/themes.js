// Theme presets are data, not user-authored CSS. Selecting a preset only changes
// its visual settings, preserving the owner's branding, sections and content.
const theme=(id,name,category,description,primary,secondary,darkBg,lightBg,mode,font,radius,layout,pattern,composition='split')=>({id,name,category,description,primary,secondary,darkBg,lightBg,mode,font,radius,layout,pattern,composition});
export const themes=[
 theme('bento','Bento','Modern','Modular violet cards','#8b5cf6','#22d3ee','#0c1020','#f8fafc','dark','Inter',22,'wide','aurora'),
 theme('orbit','Orbit','Modern','Indigo orbital glow','#6366f1','#38bdf8','#0b1024','#f4f6ff','dark','Inter',28,'wide','orbit','center'),
 theme('slate-studio','Slate Studio','Modern','Calm architectural slate','#475569','#0e7490','#111923','#f1f5f9','light','System',16,'wide','lines'),
 theme('cobalt-depth','Cobalt Depth','Modern','Deep blue layered surfaces','#2563eb','#60a5fa','#080f28','#eff6ff','dark','Inter',20,'wide','diagonal','reverse'),
 theme('cloud-nine','Cloud Nine','Modern','Soft blue floating panels','#2563eb','#0891b2','#101e33','#f0f9ff','light','Inter',32,'stacked','cloud','center'),
 theme('minimal','Minimal','Minimal','Clean white and blue','#2563eb','#0891b2','#111827','#f8fafc','light','Inter',12,'wide','plain'),
 theme('paper','Paper','Minimal','Warm paper and charcoal','#57534e','#a16207','#201c19','#faf7ef','light','Serif',6,'compact','paper','center'),
 theme('monochrome','Monochrome','Minimal','Black and white structure','#a1a1aa','#71717a','#101010','#fafafa','dark','System',4,'wide','plain','reverse'),
 theme('snowline','Snowline','Minimal','Cool white, precise edges','#334155','#0369a1','#101c2a','#f8fbff','light','Inter',2,'wide','lines'),
 theme('quiet-lavender','Quiet Lavender','Minimal','Soft lavender negative space','#7c3aed','#6d28d9','#19142c','#f8f5ff','light','Inter',18,'compact','cloud','center'),
 theme('futuristic','Futuristic','Technology','Cyan and pink neon glow','#06b6d4','#ec4899','#071325','#eaf7ff','dark','Inter',22,'wide','aurora'),
 theme('cyberpunk','Cyberpunk','Technology','Electric magenta and acid lime','#e879f9','#a3e635','#170b25','#fdf4ff','dark','Mono',6,'wide','grid','reverse'),
 theme('quantum','Quantum','Technology','Blue-violet particle field','#818cf8','#2dd4bf','#10102b','#eef2ff','dark','Inter',14,'wide','dots','center'),
 theme('neon-grid','Neon Grid','Technology','Turquoise technical grid','#2dd4bf','#22d3ee','#031d21','#ecfeff','dark','Mono',10,'wide','grid'),
 theme('hologram','Hologram','Technology','Iridescent rose and ice','#c084fc','#67e8f9','#17132a','#f5f3ff','dark','Inter',36,'stacked','prism','center'),
 theme('terminal','Terminal','Developer','Classic green terminal','#22c55e','#a3e635','#07130b','#f0fdf4','dark','Mono',5,'wide','grid'),
 theme('midnight-code','Midnight Code','Developer','Indigo code editor','#a5b4fc','#f9a8d4','#101527','#eef2ff','dark','Mono',12,'wide','lines','reverse'),
 theme('amber-console','Amber Console','Developer','Amber on midnight black','#fbbf24','#fb923c','#18120b','#fffbeb','dark','Mono',3,'compact','scan'),
 theme('blueprint','Blueprint','Developer','Engineering blue and graph paper','#38bdf8','#93c5fd','#0b2445','#eff6ff','dark','Mono',8,'wide','grid'),
 theme('dev-light','Dev Light','Developer','Light technical workspace','#0369a1','#0f766e','#0c2131','#f5f9fa','light','Mono',8,'wide','dots','reverse'),
 theme('executive','Executive','Business','Ink navy and gold','#b58135','#64748b','#111c2c','#f8f7f3','light','System',8,'wide','plain'),
 theme('trust-blue','Trust Blue','Business','Reliable corporate blue','#1d4ed8','#0e7490','#0e1b36','#f3f7fc','light','Inter',16,'wide','diagonal','reverse'),
 theme('emerald-office','Emerald Office','Business','Professional green accent','#047857','#0f766e','#09271f','#f0fdf7','light','Inter',12,'compact','lines'),
 theme('graphite-pro','Graphite Pro','Business','Premium graphite and silver','#cbd5e1','#94a3b8','#151920','#f1f5f9','dark','System',9,'wide','plain','reverse'),
 theme('wine-suite','Wine Suite','Business','Burgundy and soft cream','#9f1239','#a16207','#281619','#fff8f4','light','Serif',10,'wide','paper','center'),
 theme('editorial','Editorial','Editorial','Magazine-style typography','#b45309','#57534e','#211a16','#fffaf1','light','Serif',4,'stacked','paper','center'),
 theme('ink-and-ivory','Ink & Ivory','Editorial','High contrast print-inspired','#292524','#9a3412','#171412','#fffdf5','light','Serif',0,'compact','plain','reverse'),
 theme('rose-journal','Rose Journal','Editorial','Muted rose and bookish serif','#be185d','#a16207','#2b1622','#fff5f7','light','Serif',14,'stacked','cloud','center'),
 theme('olive-press','Olive Press','Editorial','Earthy olive and parchment','#4d7c0f','#92400e','#202316','#f8f7ed','light','Serif',3,'wide','lines'),
 theme('night-reader','Night Reader','Editorial','Warm text on deep ink','#fcd34d','#c4b5fd','#201c24','#fff8ed','dark','Serif',12,'compact','paper','center'),
 theme('candy-pop','Candy Pop','Creative','Playful pink and teal','#db2777','#0891b2','#2a1027','#fff1f8','light','Inter',34,'wide','prism','center'),
 theme('sunset','Sunset','Creative','Coral and violet evening glow','#fb7185','#c084fc','#251229','#fff4ee','dark','Inter',28,'wide','aurora'),
 theme('electric-lime','Electric Lime','Creative','Bold chartreuse on graphite','#bef264','#facc15','#181d12','#f7fee7','dark','System',4,'wide','diagonal','reverse'),
 theme('peach-studio','Peach Studio','Creative','Peach and berry pastel','#be185d','#c2410c','#2a1719','#fff4e8','light','Inter',30,'stacked','cloud','center'),
 theme('violet-mesh','Violet Mesh','Creative','Vibrant violet with blue mesh','#a78bfa','#60a5fa','#171032','#faf5ff','dark','Inter',20,'wide','dots','reverse'),
 theme('forest','Forest','Nature','Deep evergreen and moss','#4ade80','#a3e635','#0b211a','#f0fdf4','dark','Inter',20,'wide','cloud'),
 theme('ocean','Ocean','Nature','Deep ocean and turquoise','#22d3ee','#2dd4bf','#082432','#ecfeff','dark','Inter',26,'stacked','aurora','center'),
 theme('desert-sand','Desert Sand','Nature','Terracotta and sand','#b45309','#9a3412','#2a1d12','#fff7e7','light','Serif',16,'compact','paper'),
 theme('sage','Sage','Nature','Moss green, natural whites','#3f6212','#0f766e','#202a21','#f3f7ed','light','System',22,'wide','cloud','reverse'),
 theme('glacier','Glacier','Nature','Pale ice, crisp navy','#0369a1','#0e7490','#0c2237','#edfaff','light','Inter',25,'wide','prism','center'),
 theme('black-gold','Black & Gold','Luxury','Onyx, gold and fine borders','#f2c66d','#d97706','#12110f','#fffaf0','dark','Serif',8,'wide','lines','center'),
 theme('royal-purple','Royal Purple','Luxury','Deep violet and champagne','#d8b4fe','#f5d38a','#1c112e','#fbf7ff','dark','Serif',18,'wide','orbit','reverse'),
 theme('pearl','Pearl','Luxury','Pearlescent cream and bronze','#925f35','#9f7aea','#251d20','#fffdf8','light','Serif',24,'compact','cloud','center'),
 theme('ruby','Ruby','Luxury','Ruby and rose gold','#fda4af','#f7c18a','#300e19','#fff1f2','dark','Serif',10,'stacked','aurora','center'),
 theme('sapphire','Sapphire','Luxury','Midnight sapphire and silver','#93c5fd','#d1d5db','#0b1638','#f1f6ff','dark','Serif',14,'wide','prism'),
 theme('retro-wave','Retro Wave','Retro','Fuchsia and orange synthwave','#f472b6','#fb923c','#210d32','#fff1f7','dark','System',8,'wide','scan','center'),
 theme('pixel-lab','Pixel Lab','Retro','Pixel green and violet','#86efac','#c084fc','#141a20','#f0fdf4','dark','Mono',0,'wide','dots','reverse'),
 theme('sunny-70s','Sunny 70s','Retro','Golden ochre and burnt orange','#92400e','#c2410c','#2e2116','#ffefd1','light','Serif',24,'compact','paper','center'),
 theme('arcade','Arcade','Retro','Blue and cherry arcade palette','#60a5fa','#fb7185','#121328','#eff6ff','dark','Mono',4,'wide','grid'),
 theme('vintage-mint','Vintage Mint','Retro','Mint and warm red','#0f766e','#be123c','#142723','#f1faf0','light','System',12,'wide','diagonal','reverse')
];
export const themeCategories=[...new Set(themes.map(t=>t.category))];
export const themeById=id=>themes.find(t=>t.id===id)||themes[0];
export function applyTheme(current,id){
 const {id:theme,primary,secondary,darkBg,lightBg,mode,font,radius,layout}=themeById(id);
 return {...current,theme,primary,secondary,darkBg,lightBg,mode,font,radius,layout};
}
export function filterThemes(query='',category='All',mode='All'){
 const q=query.trim().toLowerCase();
 return themes.filter(t=>(category==='All'||t.category===category)&&(mode==='All'||t.mode===mode)&&(!q||[t.name,t.id,t.category,t.description].join(' ').toLowerCase().includes(q)));
}
