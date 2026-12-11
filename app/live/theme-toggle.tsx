'use client';
import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';

const KEY='cmz-theme';
export const themeScript=`try{var t=localStorage.getItem('${KEY}');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

function current(){return document.documentElement.dataset.theme==='dark'?'dark':'light'}

export default function ThemeToggle(){
  const [theme,setTheme]=useState<'light'|'dark'|null>(null);
  useEffect(()=>{
    setTheme(current());
    // Follow the phone's setting until the reader picks one themselves.
    const mq=matchMedia('(prefers-color-scheme: dark)');
    const follow=()=>{let saved=null;try{saved=localStorage.getItem(KEY)}catch{}if(saved)return;const t=mq.matches?'dark':'light';document.documentElement.dataset.theme=t;setTheme(t)};
    mq.addEventListener('change',follow);return()=>mq.removeEventListener('change',follow);
  },[]);
  if(!theme)return <span className="theme-toggle-slot" aria-hidden="true"/>;
  const next=theme==='dark'?'light':'dark';
  return <button type="button" className="theme-toggle" aria-label={`Switch to ${next} mode`} title={`${next[0].toUpperCase()+next.slice(1)} mode`} onClick={()=>{document.documentElement.dataset.theme=next;try{localStorage.setItem(KEY,next)}catch{}setTheme(next)}}>
    {theme==='dark'?<Sun size={18} aria-hidden="true"/>:<Moon size={18} aria-hidden="true"/>}
  </button>;
}
