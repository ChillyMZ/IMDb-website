import type {Metadata} from 'next';
import Link from 'next/link';
import {reelBooks} from './reel-books';
import {SITE_URL} from '../site-config';
import '../books/books.css';
// Link-in-bio page for Reel viewers: the books from this week's Reels, one tap from rating chapter 1.
// Guests can rate without an account, so there is no sign-in step between here and a saved score.
export const metadata:Metadata={title:'Rate the books from my Reels | ChillyMZ',description:'Rate the books from this week’s @chillymz Reels chapter by chapter. No account needed.',alternates:{canonical:SITE_URL+'/rate/'}};
export default function Rate(){return <div className="seo-books reel-rate"><header><Link href="/">ChillyMZ <span>●</span></Link><Link href="/books/">All books</Link></header><main id="main-content"><p className="seo-kicker">FROM THE REELS</p><h1>Do you agree with my scores?</h1><p>Pick a book and rate it chapter by chapter. No account needed: tap a score and it counts.</p><ul className="reel-list">{reelBooks.map(b=>{const book='/?book='+encodeURIComponent(b.id);return <li key={b.id}><Link className="reel-card" href={book+'&chapter=1'}>{b.cover&&<img src={b.cover} alt="" width={72} height={108}/>}<span><b>{b.title}</b><small>{b.author} · {b.chapter_count} chapters</small><em>Rate chapter 1 →</em></span></Link><Link className="reel-grid" href={book}>See the grid</Link></li>})}</ul><p className="reel-more"><Link href="/">Different book? Search all books →</Link></p></main></div>}
