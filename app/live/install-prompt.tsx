'use client';
// After a reader's third rating, once: help them keep ChillyMZ one tap away.
// Inside Instagram/TikTok the site can't be installed, so we explain how to open it in the real browser first.
import {useEffect,useState} from 'react';
import {trackEvent} from '../analytics-client';

const KEY='cmz-a2hs';
type Kind='inapp'|'ios'|'android'|null;
function detect():{kind:Kind;app:string}{
 const ua=navigator.userAgent||'';
 const standalone=window.matchMedia?.('(display-mode: standalone)').matches||(navigator as any).standalone;
 if(standalone)return {kind:null,app:''};
 const app=/Instagram/i.test(ua)?'Instagram':/musical_ly|TikTok|Bytedance/i.test(ua)?'TikTok':/Barcelona|Threads/i.test(ua)?'Threads':/FBAN|FBAV/i.test(ua)?'Facebook':/Snapchat/i.test(ua)?'Snapchat':'';
 if(app)return {kind:'inapp',app};
 if(/iPhone|iPad|iPod/i.test(ua))return {kind:'ios',app:''};
 if(/Android/i.test(ua))return {kind:'android',app:''};
 return {kind:null,app:''};
}

export default function InstallPrompt({rated,guest}:{rated:number;guest:boolean}){
 const [show,setShow]=useState(false),[env,setEnv]=useState<{kind:Kind;app:string}>({kind:null,app:''}),[deferred,setDeferred]=useState<any>(null),[copied,setCopied]=useState(false);
 useEffect(()=>{const on=(e:Event)=>{e.preventDefault();setDeferred(e)};window.addEventListener('beforeinstallprompt',on);return()=>window.removeEventListener('beforeinstallprompt',on)},[]);
 useEffect(()=>{if(rated<3)return;try{if(localStorage.getItem(KEY))return}catch{return}const d=detect();if(!d.kind)return;const t=setTimeout(()=>{setEnv(d);setShow(true);try{localStorage.setItem(KEY,'1')}catch{}trackEvent('click',{code:'a2hs_shown_'+d.kind})},1500);return()=>clearTimeout(t)},[rated]);
 if(!show)return null;
 const close=(how:string)=>{setShow(false);trackEvent('click',{code:'a2hs_'+how})};
 async function copy(){try{await navigator.clipboard.writeText(location.origin+location.pathname);setCopied(true);trackEvent('click',{code:'a2hs_copy'})}catch{setCopied(false)}}
 async function install(){if(!deferred)return;deferred.prompt();const r=await deferred.userChoice.catch(()=>null);setDeferred(null);close(r?.outcome==='accepted'?'installed':'install_dismissed')}
 return <aside className="a2hs" role="dialog" aria-labelledby="a2hs-h" aria-modal="false">
  <button type="button" className="a2hs-x" aria-label="Close" onClick={()=>close('closed')}>×</button>
  <h2 id="a2hs-h">Keep ChillyMZ one tap away</h2>
  {env.kind==='inapp'&&<><p>You’re inside {env.app}, so this page disappears when you scroll on. Open it in your browser, then add it to your Home Screen.</p>
   <ol><li>Tap <b>⋯</b> at the top right</li><li>Choose <b>Open in browser</b> (or <b>Open in Safari</b>)</li><li>Tap <b>Share</b>, then <b>Add to Home Screen</b></li></ol>
   {guest&&<p className="a2hs-note">Ratings you made here stay in {env.app} unless you have a free account.</p>}
   <button type="button" className="a2hs-btn" onClick={copy}>{copied?'Link copied':'Copy link instead'}</button></>}
  {env.kind==='ios'&&<><p>Add it to your Home Screen and it opens like an app.</p><ol><li>Tap <b>Share</b> at the bottom of Safari</li><li>Choose <b>Add to Home Screen</b></li></ol></>}
  {env.kind==='android'&&<><p>Add it to your Home Screen and it opens like an app.</p>{deferred?<button type="button" className="p-primary a2hs-btn" onClick={install}>Add to Home Screen</button>:<ol><li>Tap <b>⋮</b> in your browser</li><li>Choose <b>Add to Home screen</b></li></ol>}</>}
  <button type="button" className="a2hs-later" onClick={()=>close('later')}>Not now</button>
 </aside>;
}
