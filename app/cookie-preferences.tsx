"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {trackView} from './analytics-client';
export default function CookiePreferences({page=false}:{page?:boolean}){
 const [choice,setChoice]=useState<string|null>(null),[settings,setSettings]=useState(false),[analytics,setAnalytics]=useState(false),[ready,setReady]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{const refresh=()=>{const found=document.cookie.split('; ').find(c=>c.startsWith('chillymz_metrics='))?.split('=')[1];const current=document.cookie.split('; ').includes('chillymz_metrics_version=5');setChoice(!current?null:found==='deny'?'deny':found==='allow'?'allow':null);setReady(true)};refresh();window.addEventListener('chillymz-consent',refresh);return()=>window.removeEventListener('chillymz-consent',refresh)},[]);
 function choose(value:string){const privacySignal=navigator.doNotTrack==='1'||(navigator as any).globalPrivacyControl;const actual=privacySignal?'deny':value;document.cookie=`chillymz_metrics=${actual}; Path=/; Max-Age=15552000; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;document.cookie=`chillymz_metrics_version=5; Path=/; Max-Age=15552000; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;setChoice(actual);setNotice(actual==='allow'?'Cookies allowed. Thanks!':'Okay, analytics cookies are off.');window.dispatchEvent(new Event('chillymz-consent'));if(actual==='allow'&&page)trackView('cookies')}
 if(!ready||(!page&&(choice||/\/cookies\/?$/.test(location.pathname))))return null;
 const buttons=<div className="cookie-actions consent-actions"><button type="button" className="consent-no" onClick={()=>choose('deny')}>No</button><button type="button" className="consent-yes" onClick={()=>choose('allow')}>Yes</button></div>;
 if(!page)return <section className="cookie-banner cmz-consent" role="dialog" aria-label="Cookie preferences">{settings?<>
  <h2>Cookie settings</h2>
  <div className="cc-row"><div><b>Essential</b><span>Sign-in and your cookie choice. Always on.</span></div><span className="cc-always">Always on</span></div>
  <label className="cc-row"><div><b>Analytics</b><span>Return visits, which pages and buttons are used, and book searches. No ads, ever.</span></div><input type="checkbox" role="switch" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/></label>
  <button type="button" className="cc-primary" onClick={()=>choose(analytics?'allow':'deny')}>Save choices</button>
  <div className="cc-links"><button type="button" onClick={()=>setSettings(false)}>Back</button><Link href="/cookies/">Cookie details</Link></div>
 </>:<>
  <h2>We value your privacy</h2>
  <p>We use cookies to see how the site is used and make ChillyMZ better. <b className="cc-noads">No ads, ever.</b></p>
  <button type="button" className="cc-primary" onClick={()=>choose('allow')}>Accept all cookies</button>
  <div className="cc-links"><button type="button" onClick={()=>setSettings(true)}>Cookie settings</button><button type="button" onClick={()=>choose('deny')}>Reject all</button></div>
 </>}</section>;
 return <section className="cookie-page" aria-label="Cookie preferences"><h2>Your preferences</h2><p>Sign-in uses essential cookies. With your permission, ChillyMZ also records navigation, visible time, rating actions and return visits using a random browser ID or your signed-in account, plus the words typed into book search (linked to the same browser ID or account), to improve the site. No advertising trackers.</p><div className="cookie-choice"><b>Allow cookies for analytics: {choice==='allow'?'yes':choice==='deny'?'no':'not chosen yet'}</b><p>Your choice is saved in this browser for six months. You can change it here at any time. Do Not Track and Global Privacy Control signals keep analytics off.</p></div>{buttons}{notice&&<p role="status">{notice}</p>}</section>
}
