export type MetricView='books'|'book'|'chapter'|'community'|'diary'|'profile'|'submissions'|'admin'|'safety'|'privacy'|'terms'|'cookies'|'other'|'login';
type Context={book?:string;chapter?:number};
const VISITOR='chillymz.analytics.visitor',SESSION='chillymz.analytics.session';
let current:MetricView='other',context:Context={},started=0,installed=false,lastView='',lastAt=0,lastCounted='';
export function analyticsAllowed(){return typeof document!=='undefined'&&document.cookie.split('; ').includes('chillymz_metrics=allow')&&['chillymz_metrics_version=2','chillymz_metrics_version=3','chillymz_metrics_version=4','chillymz_metrics_version=5'].some(v=>document.cookie.split('; ').includes(v))&&navigator.doNotTrack!=='1'&&!(navigator as any).globalPrivacyControl}
function identity(){const now=Date.now();let v:any,s:any;try{v=JSON.parse(localStorage.getItem(VISITOR)||'null');s=JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{}if(!v||v.expires<now){v={id:crypto.randomUUID(),expires:now+90*86400000};localStorage.setItem(VISITOR,JSON.stringify(v))}if(!s||s.last<now-30*60000){s={id:crypto.randomUUID(),last:now}}s.last=now;sessionStorage.setItem(SESSION,JSON.stringify(s));return {visitor:v.id,session:s.id}}
function visibleMs(){const now=performance.now(),ms=started?Math.round(now-started):0;started=document.visibilityState==='visible'?now:0;return Math.max(0,Math.min(120000,ms))}
// Where a visit came from when the referrer is hidden (Instagram, TikTok and Threads in-app browsers hide it):
// a ?src= tag on the link (ig, tt, th, yt, fb) or the in-app browser's user agent. Kept for the visit.
const SRC_TAGS:Record<string,string>={ig:'instagram',instagram:'instagram',tt:'tiktok',tiktok:'tiktok',th:'threads',threads:'threads',yt:'youtube',youtube:'youtube',fb:'facebook',facebook:'facebook'};
function landingSource():string{try{const kept=sessionStorage.getItem('chillymz.source');if(kept)return kept;let found='';const tag=new URLSearchParams(location.search).get('src')?.toLowerCase();if(tag&&SRC_TAGS[tag])found=SRC_TAGS[tag];else{const ua=navigator.userAgent;found=/Barcelona/.test(ua)?'threads':/Instagram/.test(ua)?'instagram':/musical_ly|BytedanceWebview|TikTok/i.test(ua)?'tiktok':/FBAN|FBAV/.test(ua)?'facebook':''}if(found)sessionStorage.setItem('chillymz.source',found);return found}catch{return ''}}
// Cookie-free count for everyone (no ID, nothing stored on the device): which page or action, source, device.
const COUNTED=['rating_saved','signup_completed'];
function countAnon(kind:string,view:string,extra:{code?:string;chapter?:number}={}){if(typeof window==='undefined'||navigator.doNotTrack==='1'||(navigator as any).globalPrivacyControl)return;try{let source=landingSource();if(!source){source='direct';try{if(document.referrer){const host=new URL(document.referrer).hostname;source=host===location.hostname?'internal':/instagram|facebook|tiktok|youtube|google|bing|duckduckgo/.exec(host)?.[0]||'external'}}catch{}}
 fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'count',site:'ratings',kind,view,...extra,source,device:matchMedia('(max-width:800px)').matches?'mobile':'desktop'}),keepalive:true}).catch(()=>{})}catch{}}
export function trackEvent(event:string,details:Context&{code?:string}={}){if(COUNTED.includes(event))countAnon(event,current,{chapter:details.chapter??context.chapter});if(!analyticsAllowed())return;try{const ids=identity(),nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;let source=landingSource();if(!source){source='direct';try{if(document.referrer){const host=new URL(document.referrer).hostname;source=host===location.hostname?'internal':/instagram|facebook|tiktok|youtube|google|bing|duckduckgo/.exec(host)?.[0]||'external'}}catch{}}const payload={id:crypto.randomUUID(),...ids,event,view:current,...context,...details,consent:2,durationMs:visibleMs(),device:matchMedia('(max-width:800px)').matches?'mobile':'desktop',source,loadMs:nav&&nav.loadEventEnd>0?Math.min(60000,Math.round(nav.loadEventEnd/100)*100):null};fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{})}catch{}}
export function trackView(view:MetricView,details:Context={}){const key=JSON.stringify([view,details]);if(analyticsAllowed()&&lastView&&lastView!==key)trackEvent('heartbeat');current=view;context=details;started=document.visibilityState==='visible'?performance.now():0;if(lastView===key&&Date.now()-lastAt<1000)return;if(!analyticsAllowed()){if(lastCounted!==key){lastCounted=key;countAnon('view',view,{chapter:details.chapter})}return}lastCounted=key;countAnon('view',view,{chapter:details.chapter});lastView=key;lastAt=Date.now();trackEvent('view')}
export function installAnalytics(){if(installed||typeof window==='undefined')return;installed=true;started=document.visibilityState==='visible'?performance.now():0;const path=location.pathname;current=path.includes('/login')?'login':path.includes('/privacy')?'privacy':path.includes('/terms')?'terms':path.includes('/cookies')?'cookies':'books';
 window.addEventListener('chillymz-consent',()=>{if(analyticsAllowed()){started=performance.now();trackView(current,context)}else{localStorage.removeItem(VISITOR);sessionStorage.removeItem(SESSION);started=0;lastView=''}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')trackEvent('heartbeat');else started=performance.now()});window.addEventListener('pagehide',()=>trackEvent('exit'));setInterval(()=>{if(document.visibilityState==='visible')trackEvent('heartbeat')},30000);trackView(current);
}

// Book-search insight for the owner: sent once the reader pauses typing, once per query per visit,
// only with analytics consent (notice version 4). Stored with the cleaned words, match count, time and
// the same random browser ID (or signed-in account) used for visit analytics.
// Searches need the version-3 notice (which mentions them); earlier "allow" choices cover the other analytics only.
// Version 4 and 5 notices both describe linked searches (5 only re-asked everyone).
export function searchAllowed(){return analyticsAllowed()&&['chillymz_metrics_version=4','chillymz_metrics_version=5'].some(v=>document.cookie.split('; ').includes(v))}
let searchTimer:ReturnType<typeof setTimeout>|undefined;
export function trackSearch(query:string,results:number){
 if(searchTimer)clearTimeout(searchTimer);
 const q=query.trim();if(q.length<2||!searchAllowed())return;
 searchTimer=setTimeout(()=>{try{
  const key='chillymz.analytics.searched',seen:string[]=JSON.parse(sessionStorage.getItem(key)||'[]'),norm=q.toLowerCase();
  if(seen.includes(norm))return;sessionStorage.setItem(key,JSON.stringify([...seen,norm].slice(-50)));
  const ids=identity();fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),visitor:ids.visitor,event:'search',query:q.slice(0,120),results,consent:4}),keepalive:true}).catch(()=>{});
 }catch{}},1500);
}
