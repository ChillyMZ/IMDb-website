'use client';
// Cookie-free totals for every visitor (last 30 days). No IDs, so these are page views and taps, not people.
type Row={name:string;count:number};type Site={views:number;pages:Row[];clicks:Row[];actions:Row[];sources:Row[];devices:Row[];chapters:Row[];byDay:{day:string;views:number}[]};
const PAGES:Record<string,string>={'site-home':'Home page','site-book':'Book page','site-chapter':'Reading a chapter','site-coming':'Book 2 page',books:'Book list',book:'A book',chapter:'Rating a chapter',community:'Community',diary:'Diary',profile:'Profile',streak:'Streak',shop:'Shop',reader:'Reader profile',other:'Other'};
const ACTIONS:Record<string,string>={rating_saved:'Ratings saved',signup_completed:'Sign-ups'};
function Bars({rows,label}:{rows:Row[];label:(n:string)=>string}){const max=Math.max(1,...rows.map(r=>r.count));return rows.length?<ul className="hs-bars">{rows.slice(0,12).map(r=><li key={r.name}><span>{label(r.name)}</span><i style={{width:Math.max(4,r.count/max*100)+'%'}}/><b>{r.count}</b></li>)}</ul>:<p className="p-muted">Nothing yet.</p>}
export default function EveryoneCounts({data,site,clickLabel}:{data:Site;site:'home'|'ratings';clickLabel?:(c:string)=>string}){
 const max=Math.max(1,...data.byDay.map(d=>d.views)),week=data.byDay.slice(-7).reduce((a,d)=>a+d.views,0),today=data.byDay.at(-1)?.views||0;
 return <section className="everyone"><h3>Everyone <small>(last 30 days · no cookies needed)</small></h3>
  <p className="p-muted">Counts every visit, including people who tapped No or ignored the cookie banner. No IDs are kept, so these are page views and taps, not individual people.</p>
  <div className="pulse-tiles"><div className="pulse-tile"><strong>{today}</strong><span>page views today</span></div><div className="pulse-tile"><strong>{week}</strong><span>this week</span></div><div className="pulse-tile"><strong>{data.views}</strong><span>last 30 days</span></div>
   {data.actions.map(a=><div className="pulse-tile" key={a.name}><strong>{a.count}</strong><span>{ACTIONS[a.name]||a.name}</span></div>)}</div>
  <div className="ev-days" aria-label="Page views per day">{data.byDay.map(d=><i key={d.day} title={`${d.day}: ${d.views}`} style={{height:Math.max(2,d.views/max*100)+'%'}}/>)}</div>
  <div className="home-site-cols">
   <div><h4>Pages</h4><Bars rows={data.pages} label={n=>PAGES[n]||n}/>{site==='home'&&<><h4>Taps</h4><Bars rows={data.clicks} label={clickLabel||(n=>n)}/></>}</div>
   <div><h4>Where they came from</h4><Bars rows={data.sources} label={n=>n[0].toUpperCase()+n.slice(1)}/><h4>Device</h4><Bars rows={data.devices} label={n=>n==='mobile'?'Phone':'Desktop'}/>
    {site==='home'&&data.chapters.length>0&&<><h4>Chapters opened</h4><Bars rows={data.chapters} label={n=>n==='32'?'Epilogue':'Chapter '+n}/></>}</div>
  </div></section>;
}
