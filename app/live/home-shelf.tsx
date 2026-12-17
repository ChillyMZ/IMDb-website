'use client';
// One book shelf with tabs (Top rated, For you / Where to start, From Reels) in place of three
// separate rows of covers on the home page.
import {useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

export type ShelfTab={id:string;label:string;body:ReactNode};

export function HomeShelf({tabs}:{tabs:ShelfTab[]}){
 const [on,setOn]=useState(tabs[0]?.id||''),refs=useRef<(HTMLButtonElement|null)[]>([]);
 const live=tabs.filter(t=>t.body),cur=live.find(t=>t.id===on)||live[0];
 if(!cur)return null;
 const key=(e:KeyboardEvent,i:number)=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const n=(i+d+live.length)%live.length;setOn(live[n].id);refs.current[n]?.focus()};
 return <section className="home-shelf" aria-label="Books to start with">
  <div className="shelf-tabs" role="tablist" aria-label="Book lists">{live.map((t,i)=><button key={t.id} ref={el=>{refs.current[i]=el}} type="button" role="tab" id={'shelf-tab-'+t.id} aria-selected={t.id===cur.id} aria-controls="shelf-panel" tabIndex={t.id===cur.id?0:-1} onClick={()=>setOn(t.id)} onKeyDown={e=>key(e,i)}>{t.label}</button>)}</div>
  <div className="shelf-panel" id="shelf-panel" role="tabpanel" aria-labelledby={'shelf-tab-'+cur.id} key={cur.id}>{cur.body}</div>
 </section>;
}

export function ZoneHead({kicker,title,children}:{kicker:string;title:string;children?:ReactNode}){
 return <div className="hz-head"><span className="hz-kicker">{kicker}</span><h2>{title}</h2>{children}</div>;
}
