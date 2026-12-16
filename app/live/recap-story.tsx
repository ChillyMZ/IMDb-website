'use client';
// Full-screen, tap-through story version of the year recap. Tap right for next, left for back,
// hold to pause. Slides advance on their own unless the reader prefers reduced motion.
import {useCallback,useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {scoreBand,scoreBands} from './score-bands';
import type {YearRecap} from './year-recap';

const SLIDE_MS=5500;
const reduced=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function CountUp({to,decimals=0,ms=1100}:{to:number;decimals?:number;ms?:number}){
 const [v,setV]=useState(()=>reduced()?to:0);
 useEffect(()=>{if(reduced()){setV(to);return}let raf=0;const t0=performance.now();
  const step=(t:number)=>{const k=Math.min(1,(t-t0)/ms);setV(to*(1-Math.pow(1-k,3)));if(k<1)raf=requestAnimationFrame(step)};
  raf=requestAnimationFrame(step);return ()=>cancelAnimationFrame(raf)},[to,ms]);
 return <>{decimals?v.toFixed(decimals):Math.round(v).toLocaleString()}</>;
}

// One line of slide content that rises in after `d` tenths of a second.
const In=({d=0,className='',children}:{d?:number;className?:string;children:ReactNode})=><div className={'rx-in '+className} style={{'--d':`${d*100}ms`} as CSSProperties}>{children}</div>;

function readerType(r:YearRecap){
 const a=r.average||0,pct=r.chapters?Math.round(r.high/r.chapters*100):0;
 const t=a>=8.5?['The Big Heart','You go in wanting to love it, and usually do.']
  :a>=7.5?['The Fair Judge','Good is good. Great has to earn it.']
  :a>=6.5?['The Tough Critic','A 9 from you actually means something.']
  :['The Hard Sell','Most chapters never got past you.'];
 return {name:t[0],line:t[1],pct};
}

type Slide={bg:string;fg:string;body:ReactNode};

function slidesFor(r:YearRecap,name:string,onShare:()=>void,busy:boolean,msg:string,onReplay:()=>void):Slide[]{
 const ink='#151311',paper='#f6f2ea',teal='#2f6f78',deep='#245860',out:Slide[]=[];
 out.push({bg:ink,fg:paper,body:<>
  <In className="rx-kicker">ChillyMZ · {r.year}</In>
  <In d={2} className="rx-title">{name?`${name}, this was`:'This was'} your {r.year} in chapters.</In>
  <In d={6} className="rx-hint">Tap to start</In></>});
 out.push({bg:teal,fg:'#fff',body:<>
  <In className="rx-lead">You rated</In>
  <In d={1} className="rx-huge"><CountUp to={r.chapters}/></In>
  <In d={3} className="rx-lead">{r.chapters===1?'chapter':'chapters'} this year</In>
  <In d={6} className="rx-sub">across {r.books} {r.books===1?'book':'books'}{r.finished?`, and you finished ${r.finished}`:''}.</In></>});
 if(r.month){const max=Math.max(1,...r.months);out.push({bg:paper,fg:ink,body:<>
  <In className="rx-lead">Your busiest month was</In>
  <In d={1} className="rx-big">{r.month.name}</In>
  <In d={3} className="rx-sub">{r.month.chapters} {r.month.chapters===1?'chapter':'chapters'} rated</In>
  <In d={4} className="rx-months">{r.months.map((n,i)=><span key={i}><i style={{'--h':n/max,'--d':`${500+i*60}ms`,background:n===max?teal:'#cfc6b6'} as CSSProperties}/><small>{'JFMAMJJASOND'[i]}</small></span>)}</In></>})}
 const most=Math.max(1,...r.bands);
 out.push({bg:ink,fg:paper,body:<>
  <In className="rx-lead">Your average score</In>
  <In d={1} className="rx-huge"><CountUp to={r.average||0} decimals={1}/></In>
  <In d={3} className="rx-bands">{scoreBands.map((b,i)=><span key={b.min}><b><CountUp to={r.bands[i]} ms={900}/></b><i style={{'--h':r.bands[i]/most,'--d':`${600+i*90}ms`,background:b.color} as CSSProperties}/><small>{b.label.split(' · ')[1]}</small></span>)}</In></>});
 if(r.best){const b=scoreBand(r.best.score);out.push({bg:b?.color||teal,fg:b?.text||'#fff',body:<>
  <In className="rx-lead">Your highest-rated chapter</In>
  <In d={1} className="rx-huge"><CountUp to={r.best.score} decimals={1}/></In>
  <In d={3} className="rx-big">Chapter {r.best.chapter}</In>
  <In d={4} className="rx-sub">{r.best.title}</In></>})}
 if(r.favBook)out.push({bg:deep,fg:'#fff',body:<>
  <In className="rx-lead">Your favourite book</In>
  {r.favBook.cover&&<In d={1} className="rx-cover"><img src={r.favBook.cover} alt=""/></In>}
  <In d={3} className="rx-big">{r.favBook.title}</In>
  <In d={4} className="rx-sub">{r.favBook.author} · {r.favBook.average.toFixed(1)} average over {r.favBook.chapters} chapters</In></>});
 if(r.favAuthor)out.push({bg:paper,fg:ink,body:<>
  <In className="rx-lead">The author you kept coming back to</In>
  <In d={1} className="rx-big">{r.favAuthor.name}</In>
  <In d={3} className="rx-sub"><CountUp to={r.favAuthor.chapters}/> chapters rated</In></>});
 const t=readerType(r);
 out.push({bg:ink,fg:paper,body:<>
  <In className="rx-lead">Your reader type</In>
  <In d={2} className="rx-big rx-type">{t.name}</In>
  <In d={4} className="rx-sub">{t.line}</In>
  <In d={6} className="rx-sub">{t.pct}% of your scores were 9 or higher{r.cinema?`, and ${r.cinema} hit Cinema.`:'.'}</In></>});
 out.push({bg:paper,fg:ink,body:<>
  <In className="rx-kicker rx-dark">ChillyMZ · {r.year}</In>
  <In d={1} className="rx-title">{name?`${name}’s`:'My'} {r.year}</In>
  <In d={2} className="rx-grid">
   <div><b>{r.chapters.toLocaleString()}</b><small>chapters</small></div>
   <div><b>{r.average?.toFixed(1)??'–'}</b><small>average</small></div>
   <div><b>{r.finished}</b><small>finished</small></div>
   <div><b>{r.streak}</b><small>day best streak</small></div>
  </In>
  <In d={3} className="rx-sub">{t.name}{r.favBook?` · ${r.favBook.title}`:''}</In>
  <In d={4} className="rx-actions"><button type="button" className="rx-share" disabled={busy} onClick={e=>{e.stopPropagation();onShare()}}>{busy?'Creating…':`Share my ${r.year}`}</button><button type="button" className="rx-replay" onClick={e=>{e.stopPropagation();onReplay()}}>Watch again</button></In>
  {msg&&<p className="rx-msg" role="status">{msg}</p>}</>});
 return out;
}

export function RecapStory({recap,name,onClose,onShare,busy,msg}:{recap:YearRecap;name:string;onClose:()=>void;onShare:()=>void;busy:boolean;msg:string}){
 const [i,setI]=useState(0),[paused,setPaused]=useState(false),[run,setRun]=useState(0);
 const closeRef=useRef<HTMLButtonElement>(null),held=useRef(0),wasHeld=useRef(false);
 const slides=slidesFor(recap,name,onShare,busy,msg,()=>{setI(0);setRun(n=>n+1)});
 const last=slides.length-1;
 const go=useCallback((d:number)=>setI(n=>Math.max(0,Math.min(last,n+d))),[last]);
 useEffect(()=>{const prev=document.activeElement as HTMLElement|null;closeRef.current?.focus();const o=document.body.style.overflow;document.body.style.overflow='hidden';
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();else if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);else if(e.key===' '){e.preventDefault();setPaused(p=>!p)}};
  window.addEventListener('keydown',key);return ()=>{window.removeEventListener('keydown',key);document.body.style.overflow=o;prev?.focus?.()}},[go,onClose]);
 const s=slides[i];
 const down=()=>{wasHeld.current=false;held.current=window.setTimeout(()=>{wasHeld.current=true;setPaused(true)},220)};
 const up=(e:React.PointerEvent)=>{clearTimeout(held.current);if(wasHeld.current){setPaused(false);return}
  const r=(e.currentTarget as HTMLElement).getBoundingClientRect();go(e.clientX-r.left<r.width*0.3?-1:1)};
 return createPortal(<div className="rx-backdrop" role="dialog" aria-modal="true" aria-label={`Your ${recap.year} recap, slide ${i+1} of ${slides.length}`}>
  <div className="rx-phone" style={{background:s.bg,color:s.fg}}>
   <div className="rx-bars" aria-hidden="true">{slides.map((_,n)=><span key={n}><i className={n<i?'done':n===i&&i<last?'now':n===i?'done':''} style={{animationPlayState:paused?'paused':'running',animationDuration:`${SLIDE_MS}ms`}} onAnimationEnd={()=>go(1)} key={n===i?`${run}-${i}`:n}/></span>)}</div>
   <button ref={closeRef} type="button" className="rx-close" aria-label="Close recap" onClick={onClose}>×</button>
   <div className="rx-stage" onPointerDown={down} onPointerUp={up} onPointerCancel={()=>{clearTimeout(held.current);setPaused(false)}} onContextMenu={e=>e.preventDefault()}>
    <div className="rx-slide" key={`${run}-${i}`}>{s.body}</div>
   </div>
   <div className="rx-nav"><button type="button" aria-label="Previous slide" disabled={i===0} onClick={()=>go(-1)}>‹</button>{i<last&&<button type="button" aria-label={paused?'Play':'Pause'} onClick={()=>setPaused(p=>!p)}>{paused?'▶':'❚❚'}</button>}<button type="button" aria-label="Next slide" disabled={i===last} onClick={()=>go(1)}>›</button></div>
  </div>
 </div>,document.body);
}
