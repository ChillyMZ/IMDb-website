// "Since your last visit": what changed on the books a reader has rated, and where their taste stands out.
type R={user?:string;book:string;chapter:number;score:number;date:string};
export type Pulse={
  books:{book:string;ratings:number;readers:number}[];
  standout:{book:string;chapter:number;kind:'harsher'|'kinder';pct:number;others:number;mine:number;average:number}|null;
};

export function readerPulse(me:string,mine:R[],others:R[],since:string|null):Pulse{
  const theirs=others.filter(r=>r.user!==me);
  const books:Pulse['books']=[];
  const t=since?Date.parse(since):NaN;
  if(Number.isFinite(t)){
    const per=new Map<string,{ratings:number;readers:Set<string>}>();
    for(const r of theirs){if(Date.parse(r.date)<=t)continue;const x=per.get(r.book)||{ratings:0,readers:new Set<string>()};x.ratings++;x.readers.add(String(r.user));per.set(r.book,x)}
    for(const [book,x] of per)books.push({book,ratings:x.ratings,readers:x.readers.size});
    books.sort((a,b)=>b.ratings-a.ratings);
  }
  // Standout: the chapter where the reader sits furthest from everyone else (needs 4+ other ratings, 70%+ one way).
  const byChapter=new Map<string,number[]>();
  for(const r of theirs){const k=r.book+'|'+r.chapter;const a=byChapter.get(k)||[];a.push(r.score);byChapter.set(k,a)}
  let standout:Pulse['standout']=null,best=0;
  for(const m of mine){const scores=byChapter.get(m.book+'|'+m.chapter);if(!scores||scores.length<4)continue;
    const higher=scores.filter(s=>s>m.score).length/scores.length,lower=scores.filter(s=>s<m.score).length/scores.length;
    const kind=higher>=lower?'harsher':'kinder',share=Math.max(higher,lower);if(share<0.7)continue;
    const weight=share+Math.min(scores.length,20)/400;
    if(weight>best){best=weight;standout={book:m.book,chapter:m.chapter,kind,pct:Math.round(share*100),others:scores.length,mine:m.score,average:Math.round(scores.reduce((a,b)=>a+b,0)/scores.length*10)/10}}
  }
  return {books,standout};
}
