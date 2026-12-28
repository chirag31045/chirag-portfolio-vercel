import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const proxy={'/api':{target:'http://127.0.0.1:5000'},'/sitemap.xml':{target:'http://127.0.0.1:5000',rewrite:()=>'/api/next/sitemap'},'/rss.xml':{target:'http://127.0.0.1:5000',rewrite:()=>'/api/next/rss'}};
export default defineConfig({plugins:[react()],server:{proxy},preview:{proxy}});
