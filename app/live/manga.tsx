"use client";
import {useState} from 'react';
import {scoreBand} from './score-bands';

export type Part={type:'volume'|'arc';label:string;start:number;end:number};

// "Romance Dawn: 1-7" per line <-> parts.
export const formatParts=(parts:Part[],type:Part['type'])=>parts.filter(p=>p.type===type).map(p=>`${p.label}: ${p.start}-${p.end}`).join('\n');
export function parseParts(text:string,type:Part['type']):Part[]{
 return text.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[:\s]\s*(\d+)\s*[-–]\s*(\d+)$/);if(!m)throw Error(`Write “${l}” as Name: first-last, like “Romance Dawn: 1-7”.`);return {type,label:m[1].trim()||(type==='volume'?'Volume':'Arc'),start:Number(m[2]),end:Number(m[3])}});
}

// Arc and volume averages on a book page; tapping one opens its first chapter.
export function PartsSummary({parts,totals,onOpen}:{parts:Part[];totals:{chapter:number;average:number;count:number}[];onOpen:(chapter:number)=>void}){
 const has=(t:Part['type'])=>parts.some(p=>p.type===t);
 const [type,setType]=useState<Part['type']>(has('arc')?'arc':'volume');
 if(!parts.length)return null;
 const list=parts.filter(p=>p.type===type).map(p=>{const rs=totals.filter(t=>t.chapter>=p.start&&t.chapter<=p.end);return {...p,avg:rs.length?rs.reduce((a,r)=>a+r.average,0)/rs.length:null,rated:rs.length}});
 const best=list.filter(p=>p.avg!==null).sort((a,b)=>b.avg!-a.avg!)[0];
 return <section className="parts" aria-labelledby="parts-h"><div className="parts-head"><h2 id="parts-h">{type==='arc'?'Story arcs':'Volumes'}</h2>{has('arc')&&has('volume')&&<div className="ideas-filters" role="group" aria-label="Group chapters by"><button aria-pressed={type==='arc'} className={type==='arc'?'on':''} onClick={()=>setType('arc')}>Arcs</button><button aria-pressed={type==='volume'} className={type==='volume'?'on':''} onClick={()=>setType('volume')}>Volumes</button></div>}</div>
  {best&&<p className="parts-note">Readers’ favourite so far: <b>{best.label}</b></p>}
  <ol className="parts-list">{list.map(p=>{const b=p.avg===null?undefined:scoreBand(p.avg);return <li key={p.label+p.start}><button type="button" onClick={()=>onOpen(p.start)}><span className="parts-name"><b>{p.label}</b><small>Chapters {p.start}–{p.end}{p.rated?` · ${p.rated} rated`:''}</small></span><span className="parts-score" style={b?{background:b.color,color:b.text}:undefined}>{p.avg===null?'—':p.avg.toFixed(1)}</span></button></li>})}</ol></section>;
}
