'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {scoreBands} from './score-bands';
import {SLIDER_MAX,toPos,toScore,pct,keyStep} from './slider-scale';

type Rating={chapter:number;score:number};
type Props={
  open:boolean;onClose:()=>void;
  title:string;count:number;mine:Rating[];
  // Saves new scores and removes cleared chapters; resolves with the chapters now stored for this book, or false on failure.
  save:(list:Rating[],remove:number[])=>Promise<number[]|false>;
  onLimit:()=>void;
  limitInfo?:()=>{reason:string;retry:number}|null;
};

const band=(v:number)=>scoreBands.find(b=>v>=b.min)||scoreBands[scoreBands.length-1];
const clamp=(v:number)=>Math.min(10,Math.max(.1,Math.round(v*10)/10));

// Rate a whole finished book on one screen. Nothing is stored until Save: closing throws the changes away,
// and × clears a chapter (removing a score you saved before).
export default function QuickRate({open,onClose,title,count,mine,save,onLimit,limitInfo}:Props){
  const [saved,setSaved]=useState<Record<number,number>>({});
  const [picked,setPicked]=useState<Record<number,number>>({});
  const [status,setStatus]=useState<'idle'|'saving'|'error'|'quick'|'limited'>('idle');
  const [wait,setWait]=useState(0);

  useEffect(()=>{if(open){const m=Object.fromEntries(mine.map(r=>[r.chapter,r.score]));setSaved(m);setPicked(m);setStatus('idle')}},[open]);// eslint-disable-line react-hooks/exhaustive-deps

  const changed=Object.entries(picked).filter(([c,s])=>saved[Number(c)]!==s).map(([c,s])=>({chapter:Number(c),score:s}));
  const removed=Object.keys(saved).map(Number).filter(c=>picked[c]===undefined);
  const edits=changed.length+removed.length;

  function pick(chapter:number,score:number){setPicked(p=>({...p,[chapter]:clamp(score)}));if(status!=='saving')setStatus('idle')}
  function clear(chapter:number){setPicked(p=>{const n={...p};delete n[chapter];return n});if(status!=='saving')setStatus('idle')}

  async function commit(){
    if(!edits){onClose();return}
    setStatus('saving');
    const stored=await save(changed,removed);
    if(stored===false){setStatus('error');return}
    const now:Record<number,number>={};for(const c of stored){const s=picked[c]??saved[c];if(s!==undefined)now[c]=s}
    setSaved(now);
    const missed=changed.filter(r=>!stored.includes(r.chapter));
    if(!missed.length){onClose();return}
    const info=limitInfo?.();
    if(info?.reason==='quick'){setWait(Math.max(1,Math.ceil((info.retry||300)/60)));setStatus('quick')}
    else{setStatus('limited');onLimit()}
  }

  const done=Object.keys(picked).length;
  const note=status==='saving'?'Saving…':status==='error'?'Not saved. Check your connection and tap Save again.':status==='quick'?`Quick-rate saves 10 chapters every 5 minutes. The rest are still here: save them in about ${wait} minute${wait===1?'':'s'}.`:status==='limited'?'Guests can rate 40 chapters a day. Create a free account to save the rest.':edits?`${edits} unsaved ${edits===1?'change':'changes'}`:`${done} of ${count} rated`;

  return <Dialog open={open} onOpenChange={v=>{if(!v&&status!=='saving')onClose()}}>
    <DialogContent className="p-dialog quick-rate">
      <DialogTitle>Quick-rate {title}</DialogTitle>
      <DialogDescription>Tap or slide the bar to score a chapter. Use − and + for exact scores. Nothing saves until you tap Save.</DialogDescription>
      <ol className="qr-list">{Array.from({length:count},(_,i)=>{const n=i+1,v=picked[n],b=v===undefined?null:band(v);return <li key={n} className={v===undefined?'unset':''}>
        <div className="qr-top">
          <span className="qr-ch">Chapter {n}</span>
          {v===undefined?<span className="qr-hint">Not rated</span>:<span className="qr-ctrl">
            <button type="button" className="qr-step" aria-label={`Lower chapter ${n} by 0.1`} disabled={v<=.1} onClick={()=>pick(n,v-.1)}>−</button>
            <b className="qr-val" style={{background:b!.color,color:b!.text}}>{v.toFixed(1)}</b>
            <button type="button" className="qr-step" aria-label={`Raise chapter ${n} by 0.1`} disabled={v>=10} onClick={()=>pick(n,v+.1)}>+</button>
            <button type="button" className="qr-clear" aria-label={`Clear chapter ${n}`} onClick={()=>clear(n)}>×</button>
          </span>}
        </div>
        <div className="qr-slide" style={{'--pct':pct(v??7)+'%','--band':b?b.color:'var(--line-strong)'} as CSSProperties}>
          <input type="range" min="0" max={SLIDER_MAX} step="1" value={toPos(v??7)} aria-label={`Chapter ${n} score out of 10`} aria-valuetext={v===undefined?'Not rated':`${v.toFixed(1)} out of 10`}
            onKeyDown={e=>{const nv=keyStep(e.key,v??7);if(nv!==null){e.preventDefault();pick(n,nv)}}}
            onChange={e=>pick(n,toScore(Number(e.target.value)))}
            onPointerUp={e=>{if(v===undefined)pick(n,toScore(Number(e.currentTarget.value)))}}/>
        </div>
      </li>})}</ol>
      <div className="qr-foot">
        <span role="status" className={'qr-note'+(status==='error'||status==='limited'||status==='quick'?' warn':'')}>{note}</span>
        <button type="button" className="qr-cancel" disabled={status==='saving'} onClick={onClose}>{edits?'Cancel':'Close'}</button>
        <button type="button" className="p-primary" disabled={!edits||status==='saving'} onClick={()=>void commit()}>{edits?`Save ${edits}`:'Save'}</button>
      </div>
    </DialogContent>
  </Dialog>;
}
