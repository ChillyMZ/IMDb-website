import {trackEvent} from '../analytics-client';
const SUPABASE_URL='https://ysxaabrbngghbhfdfcqy.supabase.co';
const PUBLISHABLE_KEY='sb_publishable_ehLRNJ1i5K6QNKYVfVkOZg_CTmzsXrh';
const API_BASE=SUPABASE_URL+'/functions/v1/chillymz-api';
const ADMIN_BASE=SUPABASE_URL+'/functions/v1/chillymz-admin';
const ANALYTICS_BASE=SUPABASE_URL+'/functions/v1/chillymz-analytics';
const SESSION_KEY='chillymz.supabase.session';

type Session={access_token:string;refresh_token?:string;expires_at?:number;expires_in?:number;token_type?:string;user?:unknown};

function basePath(){if(typeof location==='undefined')return '/IMDb-website/';return location.hostname==='chillymz.github.io'?'/IMDb-website/':'/'}
function readSession():Session|null{if(typeof localStorage==='undefined')return null;try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}}
function claims(s:Session|null):{sub?:string;is_anonymous?:boolean}{try{return JSON.parse(atob(String(s?.access_token||'').split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return {}}}
export function isAnonymousSession(s=readSession()){return !!claims(s).is_anonymous}
const LEFTOVER_KEY='chillymz.anonymous.leftover';
export function saveSession(s:Session){const prev=readSession(),next={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600)};
 // Signing in over an anonymous session: keep the old one so its ratings can be moved into the real account.
 const was=claims(prev),now=claims(next);if(was.is_anonymous&&!now.is_anonymous&&was.sub!==now.sub&&prev?.refresh_token){try{localStorage.setItem(LEFTOVER_KEY,prev.refresh_token)}catch{}}
 localStorage.setItem(SESSION_KEY,JSON.stringify(next));return next}
// A silent account made on a visitor's first rating, so their scores count for everyone. Null if it can't be made.
export async function startAnonymousSession(){const f=originalFetch||window.fetch.bind(window);try{const r=await f(SUPABASE_URL+'/auth/v1/signup',{method:'POST',headers:{apikey:PUBLISHABLE_KEY,'Content-Type':'application/json'},body:'{}'});if(!r.ok)return null;const d=await r.json();return d.access_token?saveSession(d):null}catch{return null}}
// Access token for the anonymous session left behind by signing in (fresh, via its refresh token). Cleared once read.
export async function takeAnonymousLeftover(){let rt='';try{rt=localStorage.getItem(LEFTOVER_KEY)||'';localStorage.removeItem(LEFTOVER_KEY)}catch{}if(!rt)return '';const f=originalFetch||window.fetch.bind(window);try{const r=await f(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:rt})});if(!r.ok)return '';return String((await r.json()).access_token||'')}catch{return ''}}
export function clearSession(){if(typeof localStorage!=='undefined')localStorage.removeItem(SESSION_KEY)}
export function currentSession(){return readSession()}
export async function signOut(){
 const s=readSession();clearSession();
 if(s?.access_token){const f=originalFetch||window.fetch.bind(window);await f(SUPABASE_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:PUBLISHABLE_KEY,Authorization:'Bearer '+s.access_token}}).catch(()=>{});}
}

let originalFetch:typeof window.fetch|undefined;
async function refreshSession(){const s=readSession();if(!s?.refresh_token)return s;if((s.expires_at||0)>Math.floor(Date.now()/1000)+60)return s;const f=originalFetch||window.fetch.bind(window);const r=await f(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});if(!r.ok){clearSession();return null}return saveSession(await r.json())}
export async function authSession(){return refreshSession()}

export function installApiProxy(){
 if(typeof window==='undefined'||(window as any).__chillymzApiProxy)return;
 (window as any).__chillymzApiProxy=true;
 originalFetch=window.fetch.bind(window);
 window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
  const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  let path='';try{path=new URL(raw,location.href).pathname}catch{}
  if(raw.startsWith('/api/')||path.startsWith('/api/')){
   const u=new URL(raw,location.origin),endpoint=u.pathname.replace(/^\/api\//,'');
   const base=endpoint==='analytics'?ANALYTICS_BASE:(endpoint==='admin-test'||endpoint==='catalogue-import')?ADMIN_BASE:API_BASE;
   const target=new URL(base+'/'+endpoint);target.search=u.search;
   const session=await refreshSession();
   const headers=new Headers(input instanceof Request?input.headers:undefined);new Headers(init?.headers).forEach((v,k)=>headers.set(k,v));
   headers.set('apikey',PUBLISHABLE_KEY);if(session?.access_token)headers.set('Authorization','Bearer '+session.access_token);
   const opts:RequestInit={...(input instanceof Request?{method:input.method,body:input.body,credentials:'omit'}:{}),...init,headers};
   let response=await originalFetch!(target.href,opts);
   // Supabase now and then refuses a request for a split second ("JWT issued at future": its database clock runs a hair
   // behind the key it was handed) and the function answers 503. The same read succeeds a moment later, so reads try again.
   const method=String(opts.method||'GET').toUpperCase();
   for(const wait of [400,1200]){if(response.status!==503||(method!=='GET'&&method!=='HEAD'))break;await new Promise(r=>setTimeout(r,wait));response=await originalFetch!(target.href,opts);}
   if(endpoint!=='analytics'){let action:any;try{if(typeof init?.body==='string')action=JSON.parse(init.body)}catch{}if(!response.ok)trackEvent('action_error',{code:endpoint.replace(/[^a-z0-9_-]/gi,'')+':'+response.status});else if(action?.action==='rate'&&endpoint==='core')trackEvent('rating_saved',{book:action.book,chapter:action.chapter});else if(action?.action==='rate_many'&&endpoint==='core')trackEvent('rating_saved',{book:action.book,chapter:action.ratings?.[0]?.chapter});else if(endpoint==='community'&&action?.action==='post')trackEvent('discussion_posted');else if(endpoint==='community'&&action?.action==='comment')trackEvent('reply_posted');}
   return response;
  }
  return originalFetch!(input as any,init);
 };
 document.addEventListener('click',async e=>{
  if(e.defaultPrevented)return;
  const a=(e.target as HTMLElement)?.closest?.('a') as HTMLAnchorElement|null;if(!a)return;
  let u:URL;try{u=new URL(a.href,location.href)}catch{return}if(u.origin!==location.origin)return;
  const pages=location.hostname==='chillymz.github.io';
  const rawPath=pages&&u.pathname.startsWith('/IMDb-website')?u.pathname.slice('/IMDb-website'.length)||'/':u.pathname;
  if(rawPath==='/signout-with-chatgpt'){
   e.preventDefault();const s=readSession();clearSession();
   if(s?.access_token){try{await originalFetch!(SUPABASE_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:PUBLISHABLE_KEY,Authorization:'Bearer '+s.access_token}})}catch{}}
   location.href=basePath();return;
  }
  // Links to Martin's book site (chillymz.github.io/ChillyMZ/) are a different site on the same host: leave them alone.
  if(pages&&u.pathname.startsWith('/ChillyMZ'))return;
  if(pages&&!u.pathname.startsWith('/IMDb-website')){
   e.preventDefault();const suffix=rawPath==='/'?'':rawPath.replace(/^\//,'');location.href=basePath()+suffix+u.search+u.hash;return;
  }
  if(rawPath==='/'){e.preventDefault();location.href=basePath();}
 });
}

export const supabaseBrowserConfig={url:SUPABASE_URL,publishableKey:PUBLISHABLE_KEY,sessionKey:SESSION_KEY,basePath};
