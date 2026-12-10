// Profile-picture frames unlocked by reader level. Highest unlocked frame is shown.
// `exclusive` frames can't be earned with XP: only the Early Access pass unlocks them.
// Hexagon frames: three tiers each of Bronze, Silver and Gold (more wings each tier), then Diamond and Platinum.
// `exclusive` frames can't be earned with XP: only the Early Access pass unlocks them. Every other frame needs XP.
export type Frame={id:'bronze'|'bronze2'|'bronze3'|'silver'|'silver2'|'silver3'|'gold'|'gold2'|'gold3'|'diamond'|'platinum'|'founder';name:string;level:number;exclusive?:boolean};
export const FRAMES:Frame[]=[
 {id:'bronze',name:'Bronze',level:1},
 {id:'bronze2',name:'Bronze II',level:3},
 {id:'bronze3',name:'Bronze III',level:6},
 {id:'silver',name:'Silver',level:10},
 {id:'silver2',name:'Silver II',level:15},
 {id:'silver3',name:'Silver III',level:22},
 {id:'gold',name:'Gold',level:30},
 {id:'gold2',name:'Gold II',level:40},
 {id:'gold3',name:'Gold III',level:50},
 {id:'diamond',name:'Diamond',level:100},
 {id:'platinum',name:'Platinum',level:500},
 {id:'founder',name:'Founder',level:Infinity,exclusive:true},
];
export const frameOpen=(f:Frame,level:number,early=false)=>f.exclusive?early:level>=f.level;
export const frameFor=(level:number)=>[...FRAMES].reverse().find(f=>level>=f.level)||FRAMES[0];
export const nextFrame=(level:number)=>FRAMES.find(f=>!f.exclusive&&f.level>level);

// The frame a reader chose to wear (any unlocked one). Saved in this browser.
const CHOICE_KEY='cmz-frame';
export function savedFrame():Frame['id']|''{try{return (localStorage.getItem(CHOICE_KEY)||'') as Frame['id']|''}catch{return ''}}
export function saveFrame(id:Frame['id']|''){try{if(id)localStorage.setItem(CHOICE_KEY,id);else localStorage.removeItem(CHOICE_KEY)}catch{/* storage blocked */}}
// Chosen frame if it is unlocked at this level, otherwise the highest unlocked one.
// Only frames the reader put on themselves are worn; otherwise the highest level frame.
export function wornFrame(level:number,choice:string,early=false):Frame{const f=FRAMES.find(x=>x.id===choice);return f&&frameOpen(f,level,early)?f:frameFor(level)}
