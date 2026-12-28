import test from 'node:test';
import assert from 'node:assert/strict';
import {themes,themeCategories,applyTheme,filterThemes,themeById} from '../src/studio/themes.js';
import {appearance} from '../src/studio/config.js';
import {themeClasses,styleVars} from '../src/studio/appearance.js';
import {existsSync} from 'node:fs';

test('50 unique presets, 10 categories, distinct palettes and four legacy themes',()=>{
 assert.equal(themes.length,50);
 assert.equal(new Set(themes.map(t=>t.id)).size,50);
 assert.equal(new Set(themes.map(t=>[t.primary,t.secondary,t.darkBg,t.lightBg].join())).size,50);
 assert.equal(themeCategories.length,10);
 for(const c of themeCategories)assert.equal(filterThemes('',c).length,5);
 for(const id of ['bento','minimal','futuristic','terminal'])assert.equal(themeById(id).id,id);
 for(const t of themes){
  assert.match(t.id,/^[a-z][a-z0-9-]+$/);
  for(const k of ['primary','secondary','darkBg','lightBg'])assert.match(t[k],/^#[a-f\d]{6}$/i);
  const applied=applyTheme({...appearance,brand:'Personal branding',logoText:'CK',customCss:'.hero-copy{color:red}'},t.id);
  assert.equal(applied.theme,t.id);assert.equal(applied.brand,'Personal branding');assert.equal(applied.logoText,'CK');assert.equal(applied.customCss,'.hero-copy{color:red}');assert.equal(applied.sections,appearance.sections);
  assert.match(themeClasses(applied),new RegExp('theme-'+t.id+' '));
  for(const dark of [true,false]){
   const v=styleVars(applied,dark);
   assert.equal(v['--bg'],dark?t.darkBg:t.lightBg);assert.match(v['--theme-label'],/^#[a-f\d]{6}$/i);assert.match(v['--theme-button-ink'],/^#[a-f\d]{6}$/i);
  }
 }
});
test('theme search, category and mode filtering',()=>{
 assert.equal(filterThemes('  black & gold  ')[0].id,'black-gold');
 assert.equal(filterThemes('','Nature','dark').length,2);
 assert.equal(filterThemes('not-a-theme').length,0);
 assert.equal(filterThemes('','All','light').length+filterThemes('','All','dark').length,50);
});

// The projects can deploy independently. If tested together, catch allowlist drift.
test('Catalog IDs match the backend whitelist when both projects are present',async t=>{
 const path=new URL('../../backend/seed/themeIds.js',import.meta.url);
 if(!existsSync(path)){t.skip('Backend is not installed in this checkout');return;}
 const {themeIds}=await import(path.href);assert.deepEqual(themes.map(t=>t.id),themeIds);
});
