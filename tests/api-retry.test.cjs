const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(answers){
 const js=ts.transpileModule(fs.readFileSync('app/live/supabase-browser.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 const calls=[],events=[],exports={},storage=new Map();
 const location={hostname:'chillymz.github.io',origin:'https://chillymz.github.io',href:'https://chillymz.github.io/IMDb-website/',pathname:'/IMDb-website/'};
 const window={fetch:async(url,init)=>{calls.push({url:String(url),init});const status=answers.shift()??200;return Response.json({},{status})}};
 vm.runInNewContext(js,{require:()=>({trackEvent:(name,data)=>events.push({name,data})}),exports,window,location,document:{addEventListener:()=>{}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},Headers,URL,Request,Response,Date,JSON,setTimeout:fn=>setTimeout(fn,0)});
 exports.installApiProxy();
 return {window,calls,events};
}
test('A read that fails for a moment with 503 is tried again and not reported as an error',async()=>{
 const {window,calls,events}=load([503,200]);
 const res=await window.fetch('/api/catalogue?q=&sort=Popular&page=1');
 assert.equal(res.status,200);assert.equal(calls.length,2);
 assert.equal(events.filter(e=>e.name==='action_error').length,0);
});
test('A read that keeps failing stops after two retries and is reported',async()=>{
 const {window,calls,events}=load([503,503,503,200]);
 const res=await window.fetch('/api/core?book=x');
 assert.equal(res.status,503);assert.equal(calls.length,3);
 assert.equal(events.find(e=>e.name==='action_error').data.code,'core:503');
});
test('Writes are never repeated',async()=>{
 const {window,calls}=load([503,200]);
 const res=await window.fetch('/api/core',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'rate',book:'x',chapter:1,score:5})});
 assert.equal(res.status,503);assert.equal(calls.length,1);
});
test('Other errors are not retried',async()=>{
 const {window,calls}=load([404,200]);
 assert.equal((await window.fetch('/api/core?book=x')).status,404);assert.equal(calls.length,1);
});
