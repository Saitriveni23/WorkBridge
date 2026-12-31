'use client';

import {useState} from 'react';
import type {Opportunity, SkillPassportEntry} from '@/types/workbridge';
import {marketRequest} from '@/lib/account';

type Step='accept'|'submit'|'revise'|'complete'|'message'|'dispute'|'resolve';
type Stage='agreement'|'active'|'revision'|'submitted'|'completed';
export type Job={
  listingId:string;applicantId:string;employer:boolean;worker:string;employerName:string;
  stage:Stage;brief:Opportunity;history:{action:Step;actor?:"worker"|"employer";note:string;at:string}[];
};
const stages={agreement:'Awaiting agreement',active:'In progress',revision:'Revision requested',submitted:'Ready for review',completed:'Completed'};
const actions={message:"Send message",dispute:"Raise dispute",resolve:"Resolve dispute",accept:'Accept agreement',submit:'Submit work',revise:'Request revision',complete:'Approve completion'};
const historyLabels={message:"Message",dispute:"Dispute opened",resolve:"Dispute resolved",accept:'Agreement accepted',submit:'Work submitted',revise:'Revision requested',complete:'Completion approved'};

export function passportFor(jobs:Job[]):SkillPassportEntry[]{
  return jobs.filter(job=>!job.employer && job.stage==='completed').map(job=>({
    id:job.listingId,studentId:job.applicantId,taskTitle:job.brief.title,category:job.brief.category,
    employerName:job.employerName,skillsDemonstrated:job.brief.skills,verified:true,
    completionDate:new Date(job.history.at(-1)!.at).toLocaleDateString('en-IN'),
    feedback:job.history.at(-1)!.note,deliverableSummary:job.brief.deliverables.map(d=>d.text).join(' · ')
  }));
}

function WorkCard({job,refresh}:{job:Job;refresh:()=>void}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [note,setNote]=useState('');
  const {brief,stage,employer}=job;
  const actor=employer?'employer':'worker';
  const lastCase=job.history.findLast(e=>e.action==='dispute'||e.action==='resolve');
  const paused=lastCase?.action==='dispute';
  const choices:Step[]=paused?[]:employer ? (stage==='submitted'?['revise','complete']:[]) :
    stage==='agreement'?['accept']:stage==='active'||stage==='revision'?['submit']:[];
  const [discussion,setDiscussion]=useState('');
  async function act(action:Step,content=note){
    if(action==='dispute'&&!window.confirm('Pause this agreement until you resolve the dispute?'))return;
    setError('');
    if(action==='complete' && !window.confirm('Approve this submission and add it to the contributor’s Skill Passport?')) return;
    setBusy(true);
    try{
      await marketRequest('/work/'+job.listingId+'/'+job.applicantId,{method:'POST',body:JSON.stringify({action,note:content})});
      setDiscussion('');setNote('');setBusy(false);
      refresh();
    }catch(e){setError(e instanceof Error?e.message:'Please retry.');setBusy(false);}
  }
  return <article className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-lg font-bold">{brief.title}</h3><p>{job.employerName} · {job.worker}</p></div>
      <span className="rounded-full bg-[#E2F4E9] px-3 py-1 text-xs font-bold text-[#0F5132]">{paused?'Paused · Open dispute':stages[stage]}</span>
    </div>
    <div className="rounded-xl bg-[#F7F6F1] p-4">
      <strong>Work agreement</strong>
      <p className="my-2">{brief.description}</p>
      <p className="font-semibold">{brief.compensation} · {brief.estimatedHours} hours · Due {brief.deadline}</p>
      <ul className="my-2 list-inside list-disc">{brief.deliverables.map(d=><li key={d.id}>{d.text}</li>)}</ul>
      <p className="text-xs">Payment simulation · {stage==='completed'?'Paid (demo)':'No money will be collected or transferred.'}</p>
    </div>
    {job.history.map((entry,i)=><div className="border-l-2 border-emerald-200 pl-3" key={i}>
      <strong>{historyLabels[entry.action]}{entry.actor?' · '+(entry.actor===actor?'You':employer?job.worker:job.employerName):''}</strong> · {new Date(entry.at).toLocaleString()}
      <p className="whitespace-pre-wrap break-words">{entry.note}</p>
    </div>)}
    {stage==='completed' && <p className="font-semibold">Verified in the contributor’s Skill Passport.</p>}
    {choices.length>0 && choices[0]!=='accept' && <label className="block font-semibold">{employer?'Feedback for the contributor':'Submission notes or a shareable work link'}
      <textarea className="mt-2 block w-full rounded-xl border border-stone-300 p-3 font-normal" rows={3} maxLength={4000} value={note} onChange={e=>setNote(e.target.value)}/>
    </label>}
    {stage!=='completed'&&<details open={paused} className="rounded-xl border border-stone-200 p-3">
      <summary className="cursor-pointer font-semibold">{paused?'Dispute open · Work paused':'Message or raise a dispute'}</summary>
      <p className="my-2 text-xs">Only the two participants see this discussion. A dispute pauses work until the person who raised it records a resolution.</p>
      <textarea className="w-full rounded-xl border border-stone-200 p-3" aria-label="Message or dispute details" placeholder="Discuss the work or explain the issue" maxLength={4000} value={discussion} onChange={e=>setDiscussion(e.target.value)}/>
      <div className="mt-2 flex flex-wrap gap-4">
        <button className="font-semibold text-emerald-900 disabled:opacity-40" disabled={busy||!discussion.trim()} onClick={()=>act('message',discussion)}>Send message</button>
        {(!paused||lastCase?.actor===actor)&&<button className="font-semibold text-amber-900 disabled:opacity-40" disabled={busy||!discussion.trim()} onClick={()=>act(paused?'resolve':'dispute',discussion)}>{paused?'Resolve dispute':'Raise dispute'}</button>}
      </div>
    </details>}
    {error && <p role="alert">{error}</p>}
    <div className="flex flex-wrap gap-3">{choices.map(action=>
      <button key={action} disabled={busy || (action!=='accept' && !note.trim())} onClick={()=>act(action)}
        className="rounded-full bg-[#0F352B] px-5 py-2 font-semibold text-white disabled:opacity-40">{busy?'Updating…':actions[action]}</button>)}</div>
  </article>;
}

export function WorkBoard({jobs,refresh}:{jobs:Job[];refresh:()=>void}){
  return <section className="mx-auto max-w-3xl space-y-4">
    <div className="flex justify-between"><h2 className="text-2xl font-bold">Work agreements</h2><button onClick={refresh}>Refresh</button></div>
    {!jobs.length && <p>Approved applications will appear here for agreement and delivery.</p>}
    {jobs.map(job=><WorkCard key={job.listingId+job.applicantId+job.stage} job={job} refresh={refresh}/>)}
  </section>;
}
