'use client';
// Menu page: Martin's own book first (the Jace Halloway site), then the site's sections, socials and appearance.
// Opened from the menu button in the header, which replaced the sun/moon button so the phone header doesn't overflow.
import Link from 'next/link';
import {ArrowUpRight,ListOrdered,BookOpen,Users,NotebookPen,User,ShieldCheck,Camera,Music2} from 'lucide-react';
import {trackEvent} from '../analytics-client';
import ThemeToggle from './theme-toggle';

const SITE='https://chillymz.github.io/ChillyMZ/';
export const JACE_BOOK='5c40fe49-ab8c-44ef-be2f-1da5cadf256e';

export default function MenuPage({onNavigate,onOpenBook,signedIn}:{onNavigate:(tab:string)=>void;onOpenBook:(id:string)=>void;signedIn:boolean}){
 const out=(code:string)=>()=>trackEvent('click',{code});
 return <section className="menu-page" aria-labelledby="menu-title">
  <h1 id="menu-title">Menu</h1>
  <article className="menu-jace">
   <img src={SITE+'img/cover.webp'} alt="" width={96} height={144} loading="lazy"/>
   <div className="menu-jace-body">
    <span className="menu-kicker">By ChillyMZ</span>
    <h2>Jace Halloway</h2>
    <p>Book 1, <i>When Shadows Stir</i>, is free to read online, chapter by chapter. Book 2 is coming in 2027.</p>
   </div>
    <div className="menu-jace-actions">
     <a className="p-primary" href={SITE+'books/when-shadows-stir/'} onClick={out('menu_jace_read')}>Read it free</a>
     <a href={SITE} onClick={out('menu_jace_site')}>The Jace Halloway site <ArrowUpRight size={14} aria-hidden="true"/></a>
     <button type="button" onClick={()=>{trackEvent('click',{code:'menu_jace_rate'});onOpenBook(JACE_BOOK)}}>Rate its chapters</button>
    </div>
  </article>
  <h2 className="menu-head">On ChillyMZ</h2>
  <ul className="menu-list">
   {([['books','Books',BookOpen],['community','Community',Users],['lists','Lists',ListOrdered],['diary','Your diary',NotebookPen],['profile','Your profile',User],['safety','Safety & community rules',ShieldCheck]] as const).filter(([t])=>signedIn||t!=='safety').map(([t,label,I])=><li key={t}><button type="button" onClick={()=>onNavigate(t)}><I size={18} aria-hidden="true"/>{label}</button></li>)}
  </ul>
  <h2 className="menu-head">Follow</h2>
  <ul className="menu-list">
   <li><a href="https://instagram.com/chillymz" target="_blank" rel="noopener noreferrer" onClick={out('menu_instagram')}><Camera size={18} aria-hidden="true"/>Instagram<ArrowUpRight size={14} aria-hidden="true" className="menu-out"/></a></li>
   <li><a href="https://www.tiktok.com/@chilly.mz" target="_blank" rel="noopener noreferrer" onClick={out('menu_tiktok')}><Music2 size={18} aria-hidden="true"/>TikTok<ArrowUpRight size={14} aria-hidden="true" className="menu-out"/></a></li>
  </ul>
  <h2 className="menu-head">Appearance</h2>
  <div className="menu-theme"><span>Light or dark mode</span><ThemeToggle/></div>
  <p className="menu-small"><Link prefetch={false} href="/authors/">For authors</Link><Link prefetch={false} href="/privacy/">Privacy</Link><Link prefetch={false} href="/terms/">Terms</Link><Link prefetch={false} href="/cookies/">Cookie preferences</Link></p>
 </section>;
}
