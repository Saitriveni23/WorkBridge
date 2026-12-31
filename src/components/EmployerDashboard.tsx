'use client';

import { ActivityBell, Services } from './Offers';
import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Plus,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Opportunity,
  StudentProfile,
} from '@/types/workbridge';
import {
  calculateWorkFit,
  StructuredTaskDraft,
  structureTask,
} from '@/lib/workfit';

type EmployerTab = 'dashboard' | 'post' | 'talent' | 'projects';

import type { Applicant, Decision } from '@/types/workbridge';
import { StatusBadge } from './ApplicationStatus';

type Review = (application:Applicant,status:Decision)=>Promise<boolean>;

function ReviewCard({item,decide}:{item:Applicant;decide:Review}) {
  const [choice,setChoice]=useState<Decision|null>(null);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function confirm(){
    if(!choice || busy) return;
    setBusy(true);
    const ok=await decide(item,choice);
    setFailed(!ok);
    setChoice(null);
    setBusy(false);
  }
  return <article className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>{item.name}</strong><StatusBadge status={item.status}/>
    </div>
    <p className="mt-1 text-xs text-stone-600">{item.college}</p>
    <p className="mt-2 font-medium">{item.title}</p>
    {item.status==='pending' && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
      {choice ? <>
        <p className="w-full">{choice==='approved'?'Approve':'Reject'} this application? This decision is final.</p>
        <button disabled={busy} onClick={confirm} className="rounded-full bg-[#0F352B] px-4 py-2 text-white">{busy?'Saving…':'Confirm'}</button>
        <button disabled={busy} onClick={()=>setChoice(null)}>Cancel</button>
      </> : <>
        <button onClick={()=>setChoice('approved')} className="rounded-full bg-[#0F352B] px-4 py-2 text-white">Approve</button>
        <button onClick={()=>setChoice('rejected')} className="rounded-full border border-rose-200 px-4 py-2 text-rose-800">Reject</button>
      </>}
      {failed && <p role="alert">Could not save. Check the current status and retry.</p>}
    </div>}
  </article>;
}

interface EmployerDashboardProps {
  activity:Omit<React.ComponentProps<typeof ActivityBell>,"updates"|"showApplications">;
  onDecision:Review;
  organization?:string;
  applicants?:Applicant[];
  opportunities: Opportunity[];
  candidates: StudentProfile[];
  onPublishOpportunity: (
    opp: Omit<Opportunity, 'id' | 'status' | 'paymentStatus'>
  ) => Promise<boolean>;
  onConfirmCompletion: (oppId: string) => void;
  onSwitchRole: (role: 'landing' | 'student' | 'employer' | 'academic') => void;
}

export function EmployerDashboard({
  activity,
  organization, applicants, onDecision,
  opportunities,
  candidates,
  onPublishOpportunity,
  onConfirmCompletion,
  onSwitchRole,
}: EmployerDashboardProps) {
  const [tab, setTab] = useState<EmployerTab>('dashboard');
  const [informalPrompt, setInformalPrompt] = useState('');
  const [draft, setDraft] = useState<StructuredTaskDraft | null>(null);
  const [employerName, setEmployerName] = useState(organization || 'Acme Co.');
  const [publishedBanner, setPublishedBanner] = useState(false);

  const handleStructure = () => {
    if (!informalPrompt.trim()) return;
    setDraft(structureTask(informalPrompt));
    setPublishedBanner(false);
  };

  const [posting,setPosting]=useState(false);
  const [failed,setFailed]=useState(false);
  const handlePublish = async () => {
    if (!draft) return;
    setPosting(true);
    const ok=await onPublishOpportunity({
      title: draft.title,
      category: draft.category,
      employerName: employerName.trim() || organization || 'Acme Co.',
      employerVerified: !organization,
      description: informalPrompt.trim(),
      skills: draft.skills.map(s=>s.trim()).filter(Boolean),
      compensation: draft.compensation,
      duration: draft.duration,
      estimatedHours: draft.estimatedHours,
      deadline: draft.deadline,
      workMode: draft.workMode,
      location: draft.location,
      availableDaysNeeded: draft.days,
      deliverables: draft.deliverables.filter(d=>d.trim()).map((text, idx) => ({
        id: `del-${Date.now()}-${idx}`,
        text,
        completed: false,
      })),
      aiStructured: false,
    });
    setPosting(false);
    setFailed(!ok);
    if(!ok) return;
    setDraft(null);
    setInformalPrompt('');
    setPublishedBanner(true);
  };

  const referenceOpp: Opportunity = opportunities[0];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] shadow-sm overflow-hidden">
      {/* Warm Cream Sidebar (matches bottom-left mockup) */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#E6E2D8] bg-[#F7F4EE] p-5 md:flex">
        <div className="space-y-6">
          <button
            onClick={() => onSwitchRole('landing')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F352B] font-bold text-white">
              W
            </div>
            <span className="text-lg font-bold tracking-tight text-[#18221E]">
              WorkBridge
            </span>
          </button>

          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-3">
            <p className="text-xs font-bold text-[#18221E]">{employerName}</p>
            <p className="text-[11px] text-[#6C7A73]">Employer Account</p>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Briefcase },
              { id: 'post', label: 'Post Work', icon: PlusCircle },
              { id: 'talent', label: applicants?'Applications':'Find Talent', icon: Search },
              {
                id: 'projects',
                label: `My Projects (${opportunities.length})`,
                icon: ClipboardList,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as EmployerTab)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[#0F352B] text-white'
                      : 'text-[#4A5952] hover:bg-[#EDE9E0]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] bg-white p-4">
          <p className="text-xs font-bold text-[#18221E]">Need Help?</p>
          <p className="mt-0.5 text-[11px] text-[#6C7A73]">
            Our team is here for FairWork support.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 sm:p-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#7A8781]" />
            <input
              type="text"
              placeholder="Search candidates..."
              className="w-full rounded-full border border-[#E6E2D8] bg-white py-2 pl-10 pr-4 text-sm text-[#18221E] focus:border-[#0F352B] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setTab('post')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17483B]"
            >
              <Plus className="h-3.5 w-3.5" /> Post a New Project
            </button>
            <ActivityBell {...activity} updates={(applicants||[]).filter(a=>a.status==='pending').map(a=>a.name+' applied for '+a.title)} showApplications={()=>setTab('talent')}/>
          </div>
        </div>

        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-[#18221E]">Dashboard</h2>
              <p className="text-sm text-[#5D6B65]">
                Your workspace at a glance
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[#6C7A73]">
                  <Briefcase className="h-4 w-4 text-[#0F352B]" />
                  <span>Active Projects</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[#18221E]">
                  {opportunities.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[#6C7A73]">
                  <Users className="h-4 w-4 text-[#0F352B]" />
                  <span>{applicants?'Applications':'Matched Candidates'}</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[#18221E]">
                  {applicants ? applicants.length : candidates.length * 4}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[#6C7A73]">
                  <Wallet className="h-4 w-4 text-[#0F352B]" />
                  <span>Total Escrowed</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[#18221E]">{organization ? '₹0' : '₹8,500'}</p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs lg:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-bold text-[#18221E]">
                    Recent Applications
                  </h3>
                  <button
                    onClick={() => setTab('talent')}
                    className="text-xs font-semibold text-[#0F352B] hover:underline"
                  >
                    See all →
                  </button>
                </div>
                <div className="space-y-3">
                  {applicants && !applicants.length && <p className="text-sm">No applications yet.</p>}
                  {applicants?.slice(0,3).map(a=><ReviewCard key={a.listingId+a.applicantId} item={a} decide={onDecision}/>)}
                  {candidates.slice(0, 2).map((cand) => (
                    <div
                      key={cand.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F1EFE9] bg-[#FBF9F5] p-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#18221E]">
                          {cand.name}
                        </p>
                        <p className="text-xs text-[#6C7A73]">
                          {cand.college} • ★ {cand.rating}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setTab('talent')}
                          className="rounded-full border border-[#E6E2D8] bg-white px-3 py-1 text-xs font-semibold text-[#4A5952]"
                        >
                          View
                        </button>
                        <button
                          onClick={() => setTab('talent')}
                          className="rounded-full bg-[#0F352B] px-3 py-1 text-xs font-semibold text-white"
                        >
                          Shortlist
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl bg-[#EBF7F0] p-5 border border-[#CBE6D6]">
                <div>
                  <h3 className="text-lg font-bold text-[#0F352B]">
                    Find the right talent, faster.
                  </h3>
                  <p className="mt-1 text-xs text-[#3B5E4F]">
                    Use Task structuring to turn a 1-line idea into a
                    complete project brief.
                  </p>
                </div>
                <button
                  onClick={() => setTab('post')}
                  className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white"
                >
                  Draft a brief <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POST WORK WITH AI TASK STRUCTURING */}
        {tab === 'post' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-xs space-y-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#18221E]">
                  <Sparkles className="h-5 w-5 text-[#0F352B]" />
                  Task structuring
                </h2>
                <p className="mt-1 text-xs text-[#5D6B65]">
                  Describe what you need in plain language. A local template
                  suggests terms. Check the price, schedule and scope before publishing.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B4742]">
                  Business / Employer Name
                </label>
                <input
                  type="text"
                  value={employerName} readOnly={!!organization}
                  onChange={(e) => setEmployerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#3B4742]">
                    Informal Requirement
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(null);
                      setInformalPrompt(
                        "I need someone who can manage my shop's Excel records for five days."
                      );
                    }}
                    className="text-xs font-semibold text-[#0F352B] hover:underline"
                  >
                    Try Demo Prompt
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder='e.g., "I need someone who can manage my shop Excel records for five days."'
                  value={informalPrompt}
                  onChange={(e) => {setInformalPrompt(e.target.value);setDraft(null);}}
                  className="mt-1 w-full rounded-xl border border-[#E6E2D8] p-3 text-sm focus:border-[#0F352B] focus:outline-none"
                />
              </div>

              <button
                onClick={handleStructure}
                disabled={!informalPrompt.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F352B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17483B] disabled:bg-slate-300"
              >
                <Sparkles className="h-4 w-4" /> Draft assignment
              </button>

              {failed && <p role="alert">Could not publish. Check the fields and try again.</p>}
              {publishedBanner && (
                <div className="rounded-xl border border-[#CBE6D6] bg-[#EBF7F0] p-3 text-xs font-medium text-[#0F5132]">
                  Task published! Students can now see it with their WorkFit
                  score.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-xs">
              {!draft ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center text-[#8C9892]">
                  <Sparkles className="h-10 w-10 text-[#C8C2B6]" />
                  <p className="mt-2 text-sm font-medium text-[#5D6B65]">
                    Your draft will appear here
                  </p>
                  <p className="text-xs">
                    Employer approval is required before publishing.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                      Suggested terms · Review before publishing
                    </span>
                    <span className="text-xs text-[#6C7A73]">
                      <select aria-label="Category" className="max-w-40" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value as StructuredTaskDraft['category']})}>
                      {['Part-Time & Flexible Jobs','One-Time Tasks & Freelance Work','Startup & Company Projects','Academic Assist'].map(c=><option key={c}>{c}</option>)}
                    </select>
                    </span>
                  </div>

                  <input
                    type="text"
                    aria-label="Title" placeholder="Title" value={draft.title}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm font-bold text-[#18221E]"
                  />

                  <div className="grid gap-2 text-xs sm:grid-cols-3 [&_input]:min-w-0">
                    <input
                      type="text"
                      aria-label="Duration" placeholder="Duration" value={draft.duration}
                      onChange={(e) =>
                        setDraft({ ...draft, duration: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                    <input
                      type="text"
                      aria-label="Compensation" placeholder="Compensation" value={draft.compensation}
                      onChange={(e) =>
                        setDraft({ ...draft, compensation: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                    <input
                      type="text"
                      aria-label="Deadline" placeholder="Deadline" value={draft.deadline}
                      onChange={(e) =>
                        setDraft({ ...draft, deadline: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-2 [&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:border-stone-200 [&_input]:p-2">
                    <label>Estimated hours<input type="number" min={1} max={10000} value={draft.estimatedHours||''} onChange={e=>setDraft({...draft,estimatedHours:Number(e.target.value)})}/></label>
                    <label>Work mode<select className="block w-full rounded-xl border border-stone-200 p-2" value={draft.workMode} onChange={e=>setDraft({...draft,workMode:e.target.value as StructuredTaskDraft['workMode'],location:e.target.value==='Remote'?'Remote':''})}>
                      {['Remote','Hybrid','On-Site'].map(m=><option key={m}>{m}</option>)}</select></label>
                    {draft.workMode!=='Remote'&&<label>Location<input value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})}/></label>}
                    <label className="sm:col-span-2">Skills, separated by commas<input value={draft.skills.join(',')} onChange={e=>setDraft({...draft,skills:e.target.value.split(',')})}/></label>
                    <fieldset className="sm:col-span-2"><legend>Required days · Leave empty for flexible work</legend>
                      <div className="mt-2 flex flex-wrap gap-1">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><button key={d} aria-pressed={draft.days.includes(d)}
                        className="rounded-full bg-stone-100 px-2 py-1 aria-pressed:bg-emerald-900 aria-pressed:text-white"
                        onClick={()=>setDraft({...draft,days:draft.days.includes(d)?draft.days.filter(day=>day!==d):[...draft.days,d]})}>{d}</button>)}</div>
                    </fieldset>
                    <label className="sm:col-span-2">Deliverables, one per line<textarea rows={4} className="block w-full rounded-xl border border-stone-200 p-2" value={draft.deliverables.join('\n')} onChange={e=>setDraft({...draft,deliverables:e.target.value.split('\n')})}/></label>
                  </div>

                  <button
                    onClick={handlePublish} disabled={posting||!draft.location.trim()||draft.estimatedHours<1||!draft.deliverables.some(d=>d.trim())||!draft.skills.some(d=>d.trim())}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F352B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17483B]"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve & Publish
                    Listing
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FIND TALENT */}
        {tab === 'talent' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#18221E]">
              {applicants?'Applications for your listings':'WorkFit Candidate Recommendations'}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {applicants && !applicants.length && <p className="text-sm">No applications yet.</p>}
              {applicants?.map(a=><ReviewCard key={a.listingId+a.applicantId} item={a} decide={onDecision}/>)}
              {candidates.map((cand) => {
                const fit = referenceOpp
                  ? calculateWorkFit(cand, referenceOpp)
                  : null;
                return (
                  <div
                    key={cand.id}
                    className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-[#18221E]">
                          {cand.name}
                        </h3>
                        <p className="text-xs text-[#6C7A73]">{cand.college}</p>
                      </div>
                      {fit && (
                        <span className="rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                          {fit.totalScore}% Fit
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-[#5D6B65]">{cand.bio}</p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {cand.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded bg-[#F3F0EA] px-2 py-0.5 text-[11px] font-medium text-[#3B4742]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <Services category="All" search=""/>
          </div>
        )}

        {/* MY PROJECTS */}
        {tab === 'projects' && (
          <div className="space-y-4">
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#18221E]">{opp.title}</h3>
                    <p className="text-xs text-[#6C7A73]">
                      {opp.category} • {opp.compensation} • {opp.duration}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#F3F0EA] px-3 py-1 text-xs font-semibold text-[#3B4742]">
                      {opp.status.replace('_', ' ').toUpperCase()}
                    </span>
                    {opp.status === 'submitted' && (
                      <button
                        onClick={() => onConfirmCompletion(opp.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#17483B]"
                      >
                        <ShieldCheck className="h-4 w-4" /> Confirm & Update
                        Skill Passport
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}