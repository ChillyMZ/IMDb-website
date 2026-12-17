'use client';
// "Remove my rating" on the chapter screen: two taps, so a slip of the thumb doesn't delete a score.
import {useEffect,useState} from 'react';

export function RemoveRating({chapter,score,onRemove}:{chapter:number;score:number;onRemove:()=>Promise<boolean>}){
 const [ask,setAsk]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{setAsk(false)},[chapter]);
 if(!ask)return <button type="button" className="remove-rating" onClick={()=>setAsk(true)}>Remove my rating</button>;
 return <div className="remove-rating-ask" role="group" aria-label="Remove rating"><span>Remove your {score.toFixed(1)} for chapter {chapter}?</span>
  <button type="button" className="remove-rating-yes" disabled={busy} onClick={async()=>{setBusy(true);const ok=await onRemove();setBusy(false);if(ok)setAsk(false)}}>{busy?'Removing…':'Remove'}</button>
  <button type="button" className="remove-rating-no" disabled={busy} onClick={()=>setAsk(false)}>Keep it</button></div>;
}
