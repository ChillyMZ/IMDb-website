const {test}=require('node:test');const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('migration/supabase/functions/chillymz-api/argued.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:api});
const rs=(book,chapter,scores)=>scores.map(score=>({book,chapter,score}));
test('a split chapter ranks; a consensus chapter does not',()=>{
 const out=api.mostArgued([...rs('a',1,[9,9.5,4,5,8.5,6]),...rs('a',2,[8,8.2,8.4,8.1,8.3,9])]);
 assert.equal(out.length,1);assert.equal(out[0].chapter,1);assert.equal(out[0].loved,50);assert.equal(out[0].disliked,50);
});
test('needs 5 ratings and two readers on each side',()=>{
 assert.equal(api.mostArgued(rs('a',1,[9,9,4,4])).length,0);
 assert.equal(api.mostArgued(rs('a',1,[9,9,9,9,4])).length,0);
});
