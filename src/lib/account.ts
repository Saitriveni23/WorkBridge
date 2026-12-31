import { createClient } from '@supabase/supabase-js';
import type { StudentProfile } from '@/types/workbridge';

export const api = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
async function connect() {
  const response = await fetch(api+'/auth/config', {signal: AbortSignal.timeout(12000)});
  if (!response.ok) throw Error('Account service unavailable');
  const {url,key} = await response.json();
  return {client:createClient(url,key),url,key};
}
let connection: ReturnType<typeof connect> | undefined;
export function getAccountClient() {
  return connection ??= connect().catch(error => {connection=undefined; throw error;});
}

type Slot = {weekday:number; start_minute:number; end_minute:number; timezone:string};
export type Profile = {
  display_name:string; bio:string; college:string|null; organization:string|null;
  location:string|null; weekly_capacity_hours:number; roles:string[]; skills:string[]; availability:Slot[];
};

export function dashboardFor(roles:string[]) {
  if (roles.includes('student') || roles.includes('contributor')) return 'student';
  if (roles.includes('employer')) return 'employer';
  if (roles.includes('organizer')) return 'events';
  return 'academic';
}

export function asStudent(profile:Profile,id:string):StudentProfile {
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const clock=(minutes:number)=>[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
  return {
    id, name:profile.display_name, college:profile.college || '', major:'',
    location:profile.location || '', bio:profile.bio, skills:profile.skills,
    weeklyCapacityHours:profile.weekly_capacity_hours, currentWorkloadHours:0,
    availableDays:[...new Set(profile.availability.map(s=>days[s.weekday]))],
    availableTimeSlots:profile.availability.map(s=>days[s.weekday]+' '+clock(s.start_minute)+'–'+clock(s.end_minute)).join(', '),
    preferredCategories:[], workModePreference:'Hybrid', verified:false, rating:0
  };
}

export const demoApi='http://127.0.0.1:8001/api/v1';
export function demoLogin():{id:string;email:string;token:string}|null {
  if(typeof window==='undefined'||window.location.hostname!=='localhost') return null;
  return JSON.parse(sessionStorage.getItem('workbridge-demo')||'null');
}

export async function marketRequest(path:string,options:RequestInit={}) {
  const demo=demoLogin();
  const token=demo?.token ?? (await (await getAccountClient()).client.auth.getSession()).data.session?.access_token;
  if(!token) throw Error('Sign in to continue.');
  const response=await fetch((demo?demoApi:api)+path,{...options,cache:'no-store',signal:AbortSignal.timeout(30000),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});
  if(!response.ok) {
    if(demo && response.status===401){sessionStorage.removeItem('workbridge-demo');window.location.replace('/demo');}
    const detail=(await response.json().catch(()=>null))?.detail;
    throw Error(typeof detail==='string'?detail:'Could not save. Check your entries and retry.');
  }
  return response.json();
}
