'use client';
// Spoiler-safe reading position per book ("I'm on chapter X"), kept in this browser only.
// null = off; a chapter number = hide anything past it; Infinity is stored as "done" (finished the book).
import {useEffect,useState} from 'react';
const KEY='cmz-pos-',EVENT='cmz-pos';
export function readPos(book:string):number|null{try{const v=localStorage.getItem(KEY+book);if(!v)return null;if(v==='done')return Infinity;const n=Number(v);return Number.isInteger(n)&&n>0?n:null}catch{return null}}
export function writePos(book:string,pos:number|null){try{if(pos===null)localStorage.removeItem(KEY+book);else localStorage.setItem(KEY+book,pos===Infinity?'done':String(pos))}catch{}window.dispatchEvent(new CustomEvent(EVENT,{detail:book}))}
// Rating a chapter past your position means you've read it: move the position forward (only when the mode is on).
export function advancePos(book:string,chapter:number,count:number){const p=readPos(book);if(p===null||p===Infinity||chapter<=p)return;writePos(book,chapter>=count?Infinity:chapter)}
export function useReadingPos(book:string){
 const [pos,setPos]=useState<number|null>(null);
 useEffect(()=>{if(!book){setPos(null);return}setPos(readPos(book));const on=(e:Event)=>{if((e as CustomEvent).detail===book)setPos(readPos(book))};window.addEventListener(EVENT,on);return()=>window.removeEventListener(EVENT,on)},[book]);
 return pos;
}
