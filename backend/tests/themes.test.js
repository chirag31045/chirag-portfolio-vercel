import test from 'node:test';
import assert from 'node:assert/strict';
import {themeIds} from '../seed/themeIds.js';
import {appearance} from '../seed/studio.js';
import {validateStudio} from '../models/studio.js';
test('Server accepts every whitelisted theme and rejects unknown or unsafe IDs',()=>{
 assert.equal(themeIds.length,50);assert.equal(new Set(themeIds).size,50);
 for(const id of themeIds)assert.equal(validateStudio('appearance',{...appearance,theme:id}).theme,id);
 assert.throws(()=>validateStudio('appearance',{...appearance,theme:'unlisted'}));
 assert.throws(()=>validateStudio('appearance',{...appearance,theme:'bad theme'}));
});
