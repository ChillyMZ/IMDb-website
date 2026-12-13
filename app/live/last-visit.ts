// When did this reader's previous visit end? A visit is activity with no gap over 30 minutes.
// Kept on the device; the answer stays the same for the whole visit so reloads don't reset it.
const LAST='cmz-last-active',SINCE='cmz-visit-since',GAP=30*60*1000;
let cached:string|null|undefined;
export function visitSince():string|null{
  if(cached!==undefined)return cached;
  try{
    const now=Date.now(),last=Number(localStorage.getItem(LAST)||0);
    let since=sessionStorage.getItem(SINCE);
    if(last&&now-last>GAP){since=new Date(last).toISOString();sessionStorage.setItem(SINCE,since)}
    localStorage.setItem(LAST,String(now));
    return cached=since||null;
  }catch{return cached=null}
}
export function markActive(){try{localStorage.setItem(LAST,String(Date.now()))}catch{}}
