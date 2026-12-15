'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {scoreBands} from './score-bands';
import {SLIDER_MAX,toPos,toScore,pct,keyStep} from './slider-scale';

type Rating={chapter:number;score:number};
type Props={
  open:boolean;onClose:()=>void;
  title:string;count:number;mine:Rating[];
  // Saves a batch; resolves with the chapters now stored for this book, or false on failure.
  save:(list:Rating[])=>Promise<number[]|false>;
  onLimit:()=>void;
  limitInfo?:()=>{reason:string;retry:number}|null;
};

const band=(v:number)=>scoreBands.find(b=>v>=b.min)||scoreBands[scoreBands.length-1];

// Rate a whole finished book on one screen: slide an exact score (one decimal) per chapter, skip the rest.
// Changes save on their own a moment after the last tap, so nothing is lost on close.
export default function QuickRate({open,onClose,title,count,mine,save,onLimit,limitInfo}:Props){
  const [picked,setPicked]=useState<Record<number,number>>({});
  const [status,setStatus]=useState<'idle'|'saving'|'saved'|'error'|'limited'|'quick'>('idle');
  const [wait,setWait]=useState(0);
  const [savedCount,setSavedCount]=useState(0);
  const pending=useRef<Record<number,number>>({}),timer=useRef<ReturnType<typeof setTimeout>|null>(null),running=useRef<Promise<void>|null>(null);

  useEffect(()=>{if(open){setPicked(Object.fromEntries(mine.map(r=>[r.chapter,r.score])));setStatus('idle');setSavedCount(0);pending.current={}}},[open]);// eslint-disable-line react-hooks/exhaustive-deps

  async function flush(){
    if(running.current)await running.current;
    const list=Object.entries(pending.current).map(([c,s])=>({chapter:Number(c),score:s}));
    if(!list.length)return;pending.current={};setStatus('saving');
    running.current=(async()=>{
      const stored=await save(list);
      if(stored===false){for(const r of list)pending.current[r.chapter]??=r.score;setStatus('error');return}
      const missed=list.filter(r=>!stored.includes(r.chapter));
      setSavedCount(n=>n+list.length-missed.length);
      if(missed.length){const info=limitInfo?.();if(info?.reason==='quick'){const old=Object.fromEntries(mine.map(r=>[r.chapter,r.score]));setPicked(p=>{const n={...p};for(const m of missed){if(old[m.chapter]!==undefined)n[m.chapter]=old[m.chapter];else delete n[m.chapter]}return n});setWait(Math.max(1,Math.ceil((info.retry||300)/60)));setStatus('quick')}else{setStatus('limited');onLimit()}}else setStatus('saved');
    })();
    await running.current;running.current=null;
  }
  function pick(chapter:number,score:number){
    setPicked(p=>({...p,[chapter]:score}));pending.current[chapter]=score;setStatus('idle');
    if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{void flush()},1200);
  }
  async function close(){if(timer.current)clearTimeout(timer.current);await flush();onClose()}

  const done=Object.keys(picked).length;
  const note=status==='saving'?'Saving…':status==='error'?'Not saved. Check your connection, then tap Done to try again.':status==='quick'?`Quick-rate saves 10 chapters every 5 minutes. ${savedCount} saved; rate the rest in about ${wait} minute${wait===1?'':'s'}, or open each chapter to rate it now.`:status==='limited'?'Guests can rate 40 chapters a day. Create a free account to save the rest.':savedCount?`${savedCount} saved`:'Saves as you go';

  return <Dialog open={open} onOpenChange={v=>{if(!v)void close()}}>
    <DialogContent className="p-dialog quick-rate">
      <DialogTitle>Quick-rate {title}</DialogTitle>
      <DialogDescription>Slide to score each chapter you remember, like 8.4 or 6.7, and skip the rest.</DialogDescription>
      <ol className="qr-list">{Array.from({length:count},(_,i)=>{const n=i+1,v=picked[n];return <li key={n}>
        <span className="qr-ch">C{n}</span>
        <div className={'qr-slide'+(v===undefined?' unset':'')} style={{'--pct':pct(v??7)+'%','--band':v===undefined?'var(--line-strong)':band(v).color} as CSSProperties}><input type="range" min="0" max={SLIDER_MAX} step="1" value={toPos(v??7)} aria-label={`Chapter ${n} score out of 10`} aria-valuetext={v===undefined?'Not rated':`${v.toFixed(1)} out of 10`} onKeyDown={e=>{const nv=keyStep(e.key,v??7);if(nv!==null){e.preventDefault();pick(n,nv)}}} onChange={e=>pick(n,toScore(Number(e.target.value)))} onPointerUp={e=>{if(v===undefined)pick(n,toScore(Number(e.currentTarget.value)))}}/><b className="qr-val" style={v!==undefined?{background:band(v).color,color:band(v).text}:undefined}>{v===undefined?'–':v.toFixed(1)}</b></div>
      </li>})}</ol>
      <div className="qr-foot">
        <span role="status" className={'qr-note'+(status==='error'||status==='limited'||status==='quick'?' warn':'')}>{note}</span>
        <span className="qr-count">{done} of {count}</span>
        <button type="button" className="p-primary" onClick={()=>void close()}>Done</button>
      </div>
    </DialogContent>
  </Dialog>;
}
