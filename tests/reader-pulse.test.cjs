const {test}=require('node:test');const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('migration/supabase/functions/chillymz-api/pulse.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:api});
const r=(user,chapter,score,date='2026-12-10T00:00:00Z',book='b')=>({user,book,chapter,score,date});
test('counts other readers\' ratings since the last visit, not your own',()=>{
 const p=api.readerPulse('me',[r('me',1,8)],[r('me',1,8,'2026-12-12T00:00:00Z'),r('a',1,7,'2026-12-12T00:00:00Z'),r('a',2,9,'2026-12-12T00:00:00Z'),r('b',1,6,'2026-12-01T00:00:00Z')],'2026-12-11T00:00:00Z');
 assert.deepEqual(JSON.parse(JSON.stringify(p.books)),[{book:'b',ratings:2,readers:1}]);
});
test('no since means no new-ratings list',()=>{assert.equal(api.readerPulse('me',[],[r('a',1,7)],null).books.length,0)});
test('standout needs 4+ other ratings and a 70% lean',()=>{
 const others=[r('a',1,9),r('b',1,8.5),r('c',1,9.2),r('d',1,8.8),r('e',1,6)];
 const p=api.readerPulse('me',[r('me',1,7)],others,null);
 assert.equal(p.standout.kind,'harsher');assert.equal(p.standout.pct,80);assert.equal(p.standout.others,5);
 assert.equal(api.readerPulse('me',[r('me',1,7)],others.slice(0,3),null).standout,null);
 assert.equal(api.readerPulse('me',[r('me',1,8.7)],others,null).standout,null);
});
