import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {themes} from '../src/studio/themes.js';
import {emptyPortfolio,presetDesign,portfolioMarkup,portfolioDocument,slugify,safeUrl,introduction} from '../src/factory/model.js';
test('50 presets render independent portfolio pages with standalone responsive HTML',()=>{
 const css=readFileSync(new URL('../src/factory/factory.css',import.meta.url),'utf8');
 const p=emptyPortfolio();p.name='Independent user';p.role='Developer';p.email='hello@example.com';p.about='About the user';p.skills=[{name:'JavaScript',details:'Web'}];p.projects=[{title:'Original project',description:'Project description',stack:'React, Node',image:'https://example.com/photo.jpg',live:'https://example.com',repository:'https://example.com/code'}];
 for(const t of themes){p.design=presetDesign(t.id);const doc=portfolioDocument(p,css);assert.match(doc,/<!doctype html>/);assert.match(doc,/Independent user/);assert.match(doc,/Original project/);assert.match(doc,/name="viewport"/);assert.match(doc,/@media\(max-width:740px\)/);assert.doesNotMatch(doc,/undefined|Chirag Kumawat|portfolio_admin/)}
 assert.match(introduction(p),/Independent user.*Developer.*JavaScript/);assert.equal(slugify('  Rahul Sharma! '),'rahul-sharma');
 p.sections.projects=false;assert.doesNotMatch(portfolioMarkup(p),/Original project/);
});
test('Factory markup escapes untrusted text, links and style; no script in downloadable page',()=>{
 const p=emptyPortfolio();p.name='<script>alert(1)</script>';p.role='Designer"; onload="attack';p.logo='javascript:alert(1)';p.photo='data:text/html,<script>alert(1)</script>';p.email='bad" onclick="x@example.com';p.phone='123" onclick="x';p.about='<img src=x onerror=alert(1)>';
 p.projects=[{title:'"<svg onload=x>',description:'<b>literal</b>',image:'javascript:alert(1)',live:'javascript:alert(1)',repository:'https://user:pass@example.com/'}];p.design.primary='red;position:fixed';p.design.layout='" onload=x ';p.design.theme='invalid';
 const doc=portfolioDocument(p,'');
 assert.doesNotMatch(doc,/<script>|<svg|<img src=x|href="javascript:|src="javascript:|position:fixed|data:text\/html|user:pass@/);
 assert.match(doc,/&lt;script&gt;/);assert.match(doc,/&lt;b&gt;literal&lt;\/b&gt;/);assert.equal(safeUrl('javascript:alert(1)'),'');
});
test('Responsive constraints and routes cover admin drawer, mobile public menu, dialogs and tables',()=>{
 const css=readFileSync(new URL('../src/responsive.css',import.meta.url),'utf8'),admin=readFileSync(new URL('../src/admin/Admin.jsx',import.meta.url),'utf8');
 assert.match(css,/@media\(max-width:1024px\)/);assert.match(admin,/max-width:1024px/);
 assert.match(css,/\.next-table-wrap\{overflow:auto\}/);assert.match(css,/\.next-dialog-footer\{flex-wrap:wrap\}/);
 const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));assert.ok(config.rewrites.some(x=>x.source==='/portfolio/:slug'&&x.destination==='/index.html'));
});
