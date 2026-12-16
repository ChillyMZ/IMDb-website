"use client";
import {useState} from 'react';
import {scoreBands} from './score-bands';

export type ChapterInfoRow={chapter:number;title:string;description:string};
const NAMES=['Cinema','Great','Good','Mid','Bad','Garbage'];

// Chapter title, a short description (folded away for spoiler safety) and how readers split on it.
export default function ChapterInfo({chapter,info,total,admin,onSave}:{chapter:number;info?:ChapterInfoRow;total?:{average:number;count:number;hist?:number[]};admin:boolean;onSave:(title:string,description:string)=>Promise<unknown>}){
 const [edit,setEdit]=useState(false),[t,setT]=useState(info?.title||''),[d,setD]=useState(info?.description||''),[busy,setBusy]=useState(false);
 const hist=total?.hist,n=hist?hist.reduce((a,b)=>a+b,0):0;
 return <div className="ci">
  {info?.title&&<p className="ci-title">{info.title}</p>}
  {info?.description&&<details className="ci-desc"><summary>About this chapter</summary><p>{info.description}</p></details>}
  {hist&&n>0&&<div className="ci-split"><div className="ci-bar" role="img" aria-label={`How readers rated chapter ${chapter}: `+hist.map((c,i)=>c?`${c} ${NAMES[i]}`:'').filter(Boolean).join(', ')}>{hist.map((c,i)=>c?<i key={i} style={{flexGrow:c,background:scoreBands[i].color}}/>:null)}</div><p className="ci-legend">{hist.map((c,i)=>c?<span key={i}><i style={{background:scoreBands[i].color}}/>{NAMES[i]} {Math.round(100*c/n)}%</span>:null)}</p></div>}
  {admin&&<details className="ci-edit" open={edit} onToggle={e=>setEdit((e.target as HTMLDetailsElement).open)}><summary>{info?'Edit chapter info':'Add chapter title or description'}</summary><div className="live-form"><label>Title<input maxLength={200} value={t} onChange={e=>setT(e.target.value)}/></label><label>Description <small>(short, no big spoilers)</small><textarea rows={3} maxLength={600} value={d} onChange={e=>setD(e.target.value)}/></label><button className="p-primary" disabled={busy} onClick={async()=>{setBusy(true);try{await onSave(t,d);setEdit(false)}finally{setBusy(false)}}}>{busy?'Saving…':'Save chapter info'}</button></div></details>}
 </div>;
}
