import React,{useEffect,useState} from 'react';
import {api} from '../api.js';
import {portfolioMarkup,titleOf,descriptionOf} from './model.js';
export default function FactorySite(){
 const slug=location.pathname.split('/').filter(Boolean)[1]||'';
 const [result,setResult]=useState(null),[error,setError]=useState('');
 useEffect(()=>{document.title="Portfolio";document.querySelector('link[rel="manifest"]')?.remove();document.querySelector('link[rel="alternate"][type="application/rss+xml"]')?.remove();let alive=true;api('/next/portfolios/'+encodeURIComponent(slug)).then(v=>{if(alive)setResult(v)}).catch(e=>{if(alive)setError(e.status===404?'This portfolio has not been published or is unavailable.':e.message)});return()=>{alive=false}},[slug]);
 useEffect(()=>{if(!result)return;const p=result.content;document.title=titleOf(p);const set=(key,value,property=false)=>{const a=property?'property':'name';let meta=document.querySelector('meta['+a+'="'+key+'"]');if(!meta){meta=document.createElement('meta');meta.setAttribute(a,key);document.head.appendChild(meta)}meta.content=value};set('description',descriptionOf(p));set('og:title',titleOf(p),true);set('og:description',descriptionOf(p),true);set('og:image',p.photo||p.logo||'',true);let icon=document.querySelector('link[rel="icon"]');if(icon&&p.logo)icon.href=p.logo;},[result]);
 if(error)return <div className="factory-site-state"><h1>Portfolio unavailable</h1><p role="alert">{error}</p></div>;
 if(!result)return <div className="factory-site-state"><p role="status">Loading portfolio…</p></div>;
 return <div dangerouslySetInnerHTML={{__html:portfolioMarkup(result.content)}}/>;
}
