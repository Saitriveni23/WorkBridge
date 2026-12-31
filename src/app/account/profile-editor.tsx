import type { Profile } from '@/lib/account';
import {useEffect, useState, type FormEvent} from 'react';

const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const roles = ['student','contributor','organizer','employer','tutor'];
const input = 'mt-1 block w-full rounded-xl border border-[#dedbd2] bg-white px-3 py-2.5 text-sm font-normal focus:outline-[#0F5744]';
type Slot = Profile['availability'][number];
const time = (n:number) => [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
const minutes = (v:string) => Number(v.slice(0,2))*60 + Number(v.slice(3));

export default function ProfileEditor({token,api,defaultName,enter}:{token:string;api:string;defaultName:string;enter:boolean}){
  const [profile,setProfile]=useState<Profile|null>(null);
  const [existing,setExisting]=useState(false);
  const [slots,setSlots]=useState<Slot[]>([]);
  const [message,setMessage]=useState('');
  const [saving,setSaving]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const zone=slots[0]?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(()=>{
    if(profile) return;
    const controller=new AbortController();
    fetch(api+'/me',{cache:'no-store',headers:{Authorization:'Bearer '+token},signal:controller.signal})
      .then(async response=>{
        if(controller.signal.aborted) return;
        if(!response.ok) {
          setMessage(response.status===401 ? 'Your session expired. Sign in again.' :
            'Profile service unavailable. Try again in a moment.');
          return;
        }
        const data=await response.json();
        if(controller.signal.aborted) return;
        setMessage('');
        if(data && enter) {window.location.replace('/');return;}
        setExisting(Boolean(data));
        setProfile(data ?? {display_name:defaultName,roles:[],skills:[],weekly_capacity_hours:0,availability:[],bio:''});
        setSlots(data?.availability ?? []);
      }).catch(()=>{if(!controller.signal.aborted) setMessage('Cannot reach the profile service. Check your connection.');});
    return ()=>controller.abort();
  },[api,token,profile,attempt,enter,defaultName]);

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    if(!data.has('roles')) return setMessage('Choose at least one role.');
    const body={...Object.fromEntries(data),roles:data.getAll('roles'),availability:slots,
      weekly_capacity_hours:Number(data.get('weekly_capacity_hours')),
      skills:String(data.get('skills')).split(',').map(s=>s.trim()).filter(Boolean)};
    setSaving(true);
    try {
      const response=await fetch(api+'/me',{method:'PUT',signal:AbortSignal.timeout(30000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(response.ok) {window.location.replace('/');return;}
      else {
        const {detail}=await response.json();
        setMessage(Array.isArray(detail)?detail[0].msg:detail || 'Could not save.');
      }
    } catch { setMessage('Could not save. Please retry.'); }
    finally { setSaving(false); }
  }
  function update(index:number,patch:Partial<Slot>){
    setSlots(slots.map((s,i)=>i===index?{...s,...patch}:s));
    setMessage('');
  }
  if(!profile) return <div className="text-sm">
    <p role="status">{message || 'Loading profile…'}</p>
    {message && <button className="mt-3 rounded-full bg-[#0F352B] px-4 py-2 text-white"
      onClick={()=>{setMessage('');setAttempt(n=>n+1);}}>Retry</button>}
  </div>;
  return <form onSubmit={save} onChange={()=>setMessage('')} className="grid gap-5 text-sm font-semibold">
    {!existing&&<p className="rounded-xl bg-[#EAF4EF] p-4 font-normal">No saved profile was found for the account above. If you already set one up, check the email and sign in with that account before creating another profile.</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      {([['display_name','Display name'],['location','Location'],['college','College'],['organization','Organization']] as const).map(([key,label])=>
        <label key={key}>{label}<input name={key} className={input} defaultValue={profile[key]??''} maxLength={key==='display_name'?100:150} required={key==='display_name'}/></label>)}
    </div>
    <fieldset><legend>How do you use WorkBridge?</legend>
      <div className="mt-2 flex flex-wrap gap-2">{roles.filter(role=>!existing || role!=="employer" || profile.roles.includes(role)).map(role=><label key={role} className="flex items-center gap-2 rounded-full border border-[#dedbd2] px-3 py-2 capitalize has-checked:bg-[#dcebe3]">
        {existing && role==='employer' && <input type="hidden" name="roles" value="employer"/>}
        <input disabled={existing && role==='employer'} type="checkbox" name="roles" value={role} defaultChecked={profile.roles.includes(role)} className="accent-[#0F352B]"/>{role}</label>)}</div>
      {!existing && <p className="mt-2 text-xs font-normal">Choose Employer if you will post work. Employer access is fixed after signup.</p>}
    </fieldset>
    <label>About you<textarea className={input} name="bio" maxLength={1000} defaultValue={profile.bio}/></label>
    <label>Skills<input className={input} name="skills" placeholder="Python, design, public speaking" defaultValue={profile.skills.join(', ')}/></label>
    <label>Hours available per week<input className={input} type="number" name="weekly_capacity_hours" min={0} max={168} required defaultValue={profile.weekly_capacity_hours}/></label>
    <fieldset><legend>Weekly availability · {zone}</legend>
      {slots.map((s,i)=><div key={i} className="mt-2 flex flex-wrap items-center gap-2">
        <select aria-label="Day" className="rounded-lg border p-2" value={s.weekday} onChange={e=>update(i,{weekday:Number(e.target.value)})}>{days.map((d,n)=><option key={d} value={n}>{d}</option>)}</select>
        {(['start_minute','end_minute'] as const).map(k=><input key={k} aria-label={k==='start_minute'?'From':'Until'} required type="time" className="rounded-lg border p-2" value={time(s[k])} onChange={e=>update(i,{[k]:minutes(e.target.value)})}/>)}
        <button type="button" aria-label="Remove time" onClick={()=>{setSlots(slots.filter((_,n)=>n!==i));setMessage('');}}>Remove</button>
      </div>)}
      <button type="button" className="mt-3 text-[#15533F]" onClick={()=>{setSlots([...slots,{weekday:slots.length%7,start_minute:540,end_minute:600,timezone:zone}]);setMessage('');}}>+ Add time</button>
    </fieldset>
    {message && <p role="status">{message}</p>}
    <button disabled={saving} className="rounded-full bg-[#0F352B] p-3 text-white">{saving?'Saving…':'Save and go to dashboard'}</button>
  </form>;
}
