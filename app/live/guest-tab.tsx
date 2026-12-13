'use client';
// Diary and Profile for visitors without an account: show what's there, with the sign-up on the page
// instead of a pop-up that blocks the tab.
const copy={
 diary:{title:'Your reading diary',lead:'Every chapter you rate lands here.',points:['Which chapters you loved and which dragged','A weekly recap of what you read','Where you left off in every book']},
 profile:{title:'Your reader profile',lead:'Your level, streak and badges in one place.',points:['XP for every chapter you rate','A daily reading streak','Badges and avatar frames to unlock']},
};
export default function GuestTab({kind,onJoin,onBrowse}:{kind:'diary'|'profile';onJoin:()=>void;onBrowse:()=>void}){
 const c=copy[kind];
 return <section className="guest-tab p-panel">
  <p className="eyebrow">Free account</p>
  <h1>{c.title}</h1>
  <p className="gt-lead">{c.lead}</p>
  <ul>{c.points.map(p=><li key={p}>{p}</li>)}</ul>
  <button type="button" className="p-primary" onClick={onJoin}>Create free account</button>
  <p className="gt-note">No card needed. Nothing is charged. No ads, ever.</p>
  <button type="button" className="gt-browse" onClick={onBrowse}>Or rate a chapter first, no account needed</button>
 </section>;
}
