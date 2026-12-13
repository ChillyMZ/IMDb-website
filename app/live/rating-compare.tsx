"use client";
import {scoreBand,scoreBands} from './score-bands';
import {verdict,chillymzLine,type Comparison} from './stats';

// Score scale behind the two markers, built from the canonical bands (lowest first).
const scale='linear-gradient(90deg,'+[...scoreBands].reverse().map((b,i,all)=>`${b.color} ${b.min*10}% ${(all[i+1]?.min??10)*10}%`).join(',')+')';

export default function RatingCompare({result,title,onClose,floating=false,onShare,onTake}:{result:Comparison;title?:string;onClose:()=>void;floating?:boolean;onShare?:()=>void;onTake?:()=>void}){
 const other=result.others??result.estimate,you=scoreBand(result.mine),them=scoreBand(other);
 const diff=result.others===undefined?undefined:result.mine-result.others;
 return <div className={'rating-compare'+(floating?' floating':'')} role="status" aria-live="polite">
  <div className="rc-head"><span>Chapter {result.chapter}{title?' · '+title:''}</span><button type="button" aria-label="Dismiss comparison" onClick={onClose}>×</button></div>
  <div className="rc-scores">
   <div><small className="rc-label-you">You</small><b style={{background:you?.color,color:you?.text}}>{result.mine.toFixed(1)}</b></div>
   <div><small className="rc-label-them">{result.others!==undefined?'Other readers':result.estimate!==undefined?'ChillyMZ estimate':'Other readers'}</small><b style={{background:them?.color||'#2a2a2a',color:them?.text||'#b4b4b4'}}>{other===undefined?'—':other.toFixed(1)}</b></div>
   {result.chillymz!==undefined&&<div className="rc-cmz"><small className="rc-label-cmz">ChillyMZ</small><b style={{background:scoreBand(result.chillymz)?.color,color:scoreBand(result.chillymz)?.text}}>{result.chillymz.toFixed(1)}</b></div>}
  {diff!==undefined&&Math.abs(diff)>=.05&&<span className="rc-diff">{diff>0?'+':'−'}{Math.abs(diff).toFixed(1)}</span>}
  </div>
  {other!==undefined&&<div className="rc-scale" style={{background:scale}} aria-hidden="true"><i className="rc-them" style={{left:other*10+'%'}}/><i className="rc-you" style={{left:result.mine*10+'%'}}/></div>}
  {result.chillymz!==undefined&&<p className="rc-cmz-line">{chillymzLine(result)}</p>}
  <p className="rc-verdict">{verdict(result)}{result.finished?' And that’s every chapter of this book rated!':''}</p>
  {/* XP, streak and badges show in the small reward card at the top of the screen, not here. */}
  {onTake&&<button type="button" className="rc-take" onClick={onTake}>Share this take to your story</button>}
  {result.finished&&onShare&&<button type="button" className="p-primary rc-share" onClick={onShare}>Share my grid to Instagram</button>}
  {result.othersCount>0&&<small className="rc-note">Based on {result.othersCount} other reader{result.othersCount===1?'':'s'}</small>}
 </div>;
}

// Small card at the top after saving: your score next to other readers', XP, and a share link.
// It sits over the page for a few seconds and never pushes the next chapter down.
export function CompareToast({result,title,xp,onTake,onShare,onClose}:{result:Comparison;title?:string;xp?:string;onTake?:()=>void;onShare?:()=>void;onClose:()=>void}){
 const other=result.others??result.estimate,you=scoreBand(result.mine),them=other===undefined?undefined:scoreBand(other);
 return <div className={"reward-toast compare-toast"+(result.finished?" ct-long":"")}>
  <span className="ct-chips" aria-hidden="true"><b style={{background:you?.color,color:you?.text}}>{result.mine.toFixed(1)}</b>{other!==undefined&&<b className="ct-them" style={{background:them?.color,color:them?.text}}>{other.toFixed(1)}</b>}</span>
  <span className="rt-text"><b>Chapter {result.chapter} saved{title?` · ${title}`:''}</b><small>{other!==undefined?`You ${result.mine.toFixed(1)}, ${result.others!==undefined?'readers':'ChillyMZ estimate'} ${other.toFixed(1)}. `:''}{xp||''}</small>
   {(onTake||(result.finished&&onShare))&&<span className="ct-actions">{result.finished&&onShare?<button type="button" onClick={onShare}>Share my grid</button>:onTake&&<button type="button" onClick={onTake}>Share this take</button>}</span>}
  </span>
  <button type="button" className="ct-close" aria-label="Dismiss" onClick={onClose}>×</button>
 </div>;
}
