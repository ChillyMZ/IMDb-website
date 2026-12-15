// Score sliders use an uneven scale: 0.1–5 (Garbage) takes the first 20% of the track,
// 5–10 the other 80%, so the scores people actually give get room. Positions run 0–1000.
export const SLIDER_MAX=1000;
const SPLIT=200;
export const toPos=(score:number)=>Math.round(score<=5?(Math.max(.1,score)-.1)/4.9*SPLIT:SPLIT+(Math.min(10,score)-5)/5*(SLIDER_MAX-SPLIT));
export const toScore=(pos:number)=>{const s=pos<=SPLIT?.1+pos/SPLIT*4.9:5+(pos-SPLIT)/(SLIDER_MAX-SPLIT)*5;return Math.min(10,Math.max(.1,Math.round(s*10)/10))};
// Percentage along the track for a score (tick labels, fills).
export const pct=(score:number)=>toPos(score)/SLIDER_MAX*100;
// Arrow keys move exactly 0.1 (Page Up/Down 1.0) whatever the scale; returns null for other keys.
export function keyStep(key:string,score:number){const d=key==='ArrowRight'||key==='ArrowUp'?.1:key==='ArrowLeft'||key==='ArrowDown'?-.1:key==='PageUp'?1:key==='PageDown'?-1:key==='Home'?-10:key==='End'?10:0;return d?Math.min(10,Math.max(.1,Math.round((score+d)*10)/10)):null}
