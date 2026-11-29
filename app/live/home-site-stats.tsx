'use client';
// Owner analytics for the home site (chillymz.github.io/ChillyMZ): visits, where people click,
// how far they scroll, how far they read, where they leave, and how many go on to rate chapters.
type Home={visits:number;toRatings:number;pages:{view:string;visits:number}[];clicks:{code:string;visits:number}[];scroll:{view:string;visits:number;reached:{depth:number;visits:number}[]}[];chapters:{chapter:number;opened:number;finished:number}[];leftFrom:{view:string;visits:number}[]};
const PAGE:Record<string,string>={'site-home':'Home page','site-book':'Book page','site-chapter':'Reading a chapter','site-coming':'Book 2 page'};
const CLICK:Record<string,string>={hero_rate:'Hero · Rate chapters',hero_read:'Hero · Read my book',tile_rate:'Tile · Rate chapters',tile_read:'Tile · When Shadows Stir',tile_coming:'Tile · Book 2',top_bar:'Top bar · Free to read',nav_rate:'Menu · Rate chapters',nav_books:'Menu · Books',nav_about:'Menu · About',nav_instagram:'Menu · Instagram',nav_tiktok:'Menu · TikTok',footer_rate:'Footer · Rate chapters',footer_books:'Footer · Books',footer_instagram:'Footer · Instagram',footer_tiktok:'Footer · TikTok',footer_email:'Footer · Email',signup:'Book 2 email sign-up',book_start:'Book page · Start reading',book_continue:'Book page · Continue',book_rate:'Book page · Rate the chapters',toc_chapter:'Book page · Picked a chapter',chapter_rate:'After a chapter · Rate it',chapter_next:'After a chapter · Next chapter',epilogue_rate:'Finished the book · Rate it'};
export const label=(code:string)=>CLICK[code]||(code.startsWith('shelf_')?'Shelf · '+code.slice(6).replace(/-/g,' '):code);
const pct=(n:number,d:number)=>d?Math.round(n/d*100)+'%':'—';
export default function HomeSiteStats({data}:{data:Home}){
 const max=Math.max(1,...data.clicks.map(c=>c.visits));
 return <section className="home-site"><h3>Home site <small>(chillymz.github.io/ChillyMZ · last 90 days)</small></h3>
  <p className="p-muted">Only visitors who tapped Yes on the cookie banner. A visit that goes from the home site to the ratings site counts as one visit, so you can follow it in the return-visit log on the Ratings site tab.</p>
  <div className="pulse-tiles">
   <div className="pulse-tile"><strong>{data.visits}</strong><span>visits</span></div>
   <div className="pulse-tile"><strong>{pct(data.toRatings,data.visits)}</strong><span>went on to the ratings site</span><small>{data.toRatings} of {data.visits}</small></div>
   {data.pages.map(p=><div className="pulse-tile" key={p.view}><strong>{p.visits}</strong><span>{PAGE[p.view]}</span><small>visits that saw it</small></div>)}
  </div>
  <div className="home-site-cols">
   <div><h4>What people click</h4>{data.clicks.length?<ul className="hs-bars">{data.clicks.map(c=><li key={c.code}><span>{label(c.code)}</span><i style={{width:Math.max(4,c.visits/max*100)+'%'}}/><b>{c.visits}</b></li>)}</ul>:<p className="p-muted">No clicks yet.</p>}</div>
   <div><h4>How far they scroll</h4>{data.scroll.map(s=><div key={s.view} className="hs-scroll"><b>{PAGE[s.view]}</b> <small>({s.visits} visits)</small><ul>{s.reached.map(r=><li key={r.depth}><span>{r.depth}%</span><i style={{width:(s.visits?r.visits/s.visits*100:0)+'%'}}/><b>{pct(r.visits,s.visits)}</b></li>)}</ul></div>)}
    <h4>Last page before leaving</h4><p className="p-muted">Visits that left without going to the ratings site.</p>{data.leftFrom.length?<ul className="hs-plain">{data.leftFrom.map(l=><li key={l.view}><span>{PAGE[l.view]||l.view}</span><b>{l.visits}</b></li>)}</ul>:<p className="p-muted">Nobody yet.</p>}</div>
  </div>
  <h4>Reading When Shadows Stir</h4>{data.chapters.length?<div className="board-scroll"><table className="analytics-table"><thead><tr><th>Chapter</th><th>Opened</th><th>Finished</th><th>Finish rate</th></tr></thead><tbody>{data.chapters.map(c=><tr key={c.chapter}><td>{c.chapter===32?'Epilogue':'Chapter '+c.chapter}</td><td>{c.opened}</td><td>{c.finished}</td><td>{pct(c.finished,c.opened)}</td></tr>)}</tbody></table></div>:<p className="p-muted">Nobody has opened a chapter yet.</p>}
 </section>;
}
