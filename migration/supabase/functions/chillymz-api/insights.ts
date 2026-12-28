// Book page insights from readers: where people stopped, mood and pace, content warnings.
// Small samples stay hidden so one person's tap never reads as "readers say".

export const MOODS=['adventurous','dark','emotional','funny','hopeful','inspiring','lighthearted','mysterious','reflective','romantic','sad','tense'] as const;
export const PACES=['slow','medium','fast'] as const;
export const WARNINGS=['violence','gore','death','war','abuse','sexual content','self-harm','suicide','addiction','animal death','torture','racism'] as const;
export const MIN_TAGGERS=3,MIN_DNF=3,MIN_WARNING=2;

type Shelf={shelf:string;dnf_chapter:number|null};
type Tag={moods:string[];pace:string|null;warnings:string[]};

export function cleanTags(d:any){
 const moods=[...new Set((Array.isArray(d?.moods)?d.moods:[]).map(String))].filter((m:any)=>(MOODS as readonly string[]).includes(m)).slice(0,3) as string[];
 const pace=(PACES as readonly string[]).includes(String(d?.pace))?String(d.pace):null;
 const warnings=[...new Set((Array.isArray(d?.warnings)?d.warnings:[]).map(String))].filter((w:any)=>(WARNINGS as readonly string[]).includes(w)) as string[];
 return {moods,pace,warnings};
}

export function bookInsights(shelves:Shelf[],tags:Tag[],chapters:number){
 // Where readers stopped: the median chapter, and the 5-chapter stretch most of them stopped in.
 const stops=shelves.filter(s=>s.shelf==='dnf'&&Number.isInteger(s.dnf_chapter)&&s.dnf_chapter!>=1&&s.dnf_chapter!<=chapters).map(s=>s.dnf_chapter!).sort((a,b)=>a-b);
 const dnfAll=shelves.filter(s=>s.shelf==='dnf').length;
 let quit:null|{readers:number;median:number;from:number;to:number;inRange:number}=null;
 if(stops.length>=MIN_DNF){const median=stops[Math.floor((stops.length-1)/2)];let best={from:1,n:0};for(let f=1;f<=Math.max(1,chapters-4);f++){const n=stops.filter(c=>c>=f&&c<=f+4).length;if(n>best.n)best={from:f,n}}quit={readers:stops.length,median,from:best.from,to:Math.min(chapters,best.from+4),inRange:best.n}}
 const n=tags.length;
 const count=(list:string[][])=>{const m=new Map<string,number>();for(const l of list)for(const x of l)m.set(x,(m.get(x)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
 const moods=n>=MIN_TAGGERS?count(tags.map(t=>t.moods)).slice(0,4).map(([mood,c])=>({mood,pct:Math.round(c/n*100)})).filter(x=>x.pct>=20):[];
 const paceVotes=tags.filter(t=>t.pace).map(t=>t.pace!),pc=count(paceVotes.map(p=>[p]));
 const pace=paceVotes.length>=MIN_TAGGERS&&pc.length?{pace:pc[0][0],pct:Math.round(pc[0][1]/paceVotes.length*100)}:null;
 const warnings=count(tags.map(t=>t.warnings)).filter(([,c])=>c>=MIN_WARNING).map(([warning,c])=>({warning,readers:c}));
 return {taggers:n,moods,pace,warnings,quit,dnf:dnfAll};
}
