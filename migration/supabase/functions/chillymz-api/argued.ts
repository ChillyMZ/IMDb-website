// Most-argued chapters: where readers split hardest between loving it (8+) and not (under 7).
// Needs 5+ ratings and at least two readers on each side, so one outlier can't make a "debate".
export type Argued={book:string;chapter:number;count:number;average:number;loved:number;disliked:number};
export function mostArgued(ratings:{book:string;chapter:number;score:number}[],limit=5):Argued[]{
  const by=new Map<string,number[]>();
  for(const r of ratings){const k=r.book+'|'+r.chapter;const a=by.get(k)||[];a.push(r.score);by.set(k,a)}
  const out:(Argued&{weight:number})[]=[];
  for(const [k,s] of by){if(s.length<5)continue;const hi=s.filter(x=>x>=8).length,lo=s.filter(x=>x<7).length;if(hi<2||lo<2)continue;
    const mean=s.reduce((a,b)=>a+b,0)/s.length,sd=Math.sqrt(s.reduce((a,b)=>a+(b-mean)**2,0)/s.length);
    const [book,ch]=k.split('|');
    out.push({book,chapter:Number(ch),count:s.length,average:Math.round(mean*10)/10,loved:Math.round(hi/s.length*100),disliked:Math.round(lo/s.length*100),weight:Math.min(hi,lo)/s.length+sd/10});
  }
  return out.sort((a,b)=>b.weight-a.weight||b.count-a.count).slice(0,limit).map(({weight,...a})=>a);
}
