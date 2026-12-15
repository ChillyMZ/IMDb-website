'use client';
import {useState} from 'react';
import {apiResponse} from './api-response';

export type Examples={replies:{name:string;body:string}[];review:{name:string;score:number;body:string}};
export const EXAMPLES_DEFAULT:Examples={replies:[{name:'Example reader',body:'Chapter 12 is where it clicked for me. Gave it a 9.4 and stayed up to finish the next three.'},{name:'Another reader',body:'I had the opposite take. The middle dragged (a 6.8 from me), but the last five chapters are cinema.'}],review:{name:'Example reader',score:8.6,body:'The last two pages made me go back and reread the whole scene. The middle dragged a little, but the ending earns it.'}};

// Owner-only editor for the example replies and review. Everyone sees the saved version; the Example label always stays.
export default function ExampleEditor({value,onSaved}:{value:Examples;onSaved:(v:Examples)=>void}){
  const [open,setOpen]=useState(false),[draft,setDraft]=useState<Examples>(value),[busy,setBusy]=useState(false),[error,setError]=useState('');
  if(!open)return <button type="button" className="example-edit" onClick={()=>{setDraft(value);setError('');setOpen(true)}}>Edit examples</button>;
  const reply=(i:number,k:'name'|'body',v:string)=>setDraft(d=>({...d,replies:d.replies.map((r,j)=>j===i?{...r,[k]:v}:r)}));
  async function save(){setBusy(true);setError('');try{const r=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'examples',examples:draft})}),d=await apiResponse<{examples:Examples}>(r);if(!r.ok)throw Error((d as {error?:string}).error||'Not saved.');onSaved(d.examples);setOpen(false)}catch(e){setError(e instanceof Error?e.message:'Not saved. Try again.')}finally{setBusy(false)}}
  return <div className="example-form">
    {draft.replies.map((r,i)=><fieldset key={i}><legend>Reply {i+1}</legend><label>Name<input maxLength={40} value={r.name} onChange={e=>reply(i,'name',e.target.value)}/></label><label>Text<textarea maxLength={400} rows={2} value={r.body} onChange={e=>reply(i,'body',e.target.value)}/></label></fieldset>)}
    <fieldset><legend>Chapter review</legend><label>Name<input maxLength={40} value={draft.review.name} onChange={e=>setDraft(d=>({...d,review:{...d.review,name:e.target.value}}))}/></label><label>Score<input type="number" inputMode="decimal" min="0.1" max="10" step="0.1" value={draft.review.score} onChange={e=>setDraft(d=>({...d,review:{...d.review,score:Number(e.target.value)}}))}/></label><label>Text<textarea maxLength={600} rows={3} value={draft.review.body} onChange={e=>setDraft(d=>({...d,review:{...d.review,body:e.target.value}}))}/></label></fieldset>
    {error&&<p role="alert">{error}</p>}
    <div className="example-actions"><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button type="button" className="p-primary" disabled={busy} onClick={()=>void save()}>{busy?'Saving…':'Save examples'}</button></div>
  </div>;
}
