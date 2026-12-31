'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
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
  StudentService,
} from '@/types/workbridge';
import {
  calculateWorkFit,
  StructuredTaskDraft,
  structureTaskWithAI,
} from '@/lib/workfit';

type EmployerTab = 'dashboard' | 'post' | 'talent' | 'projects';

interface EmployerDashboardProps {
  opportunities: Opportunity[];
  candidates: StudentProfile[];
  services: StudentService[];
  onPublishOpportunity: (
    opp: Omit<Opportunity, 'id' | 'status' | 'paymentStatus'>
  ) => void;
  onConfirmCompletion: (oppId: string) => void;
  onSwitchRole: (role: 'landing' | 'student' | 'employer' | 'academic') => void;
}

export function EmployerDashboard({
  opportunities,
  candidates,
  services,
  onPublishOpportunity,
  onConfirmCompletion,
  onSwitchRole,
}: EmployerDashboardProps) {
  const [tab, setTab] = useState<EmployerTab>('dashboard');
  const [informalPrompt, setInformalPrompt] = useState('');
  const [draft, setDraft] = useState<StructuredTaskDraft | null>(null);
  const [employerName, setEmployerName] = useState('Acme Co.');
  const [publishedBanner, setPublishedBanner] = useState(false);

  const handleStructure = () => {
    if (!informalPrompt.trim()) return;
    setDraft(structureTaskWithAI(informalPrompt));
    setPublishedBanner(false);
  };

  const handlePublish = () => {
    if (!draft) return;
    onPublishOpportunity({
      title: draft.title,
      category: draft.category,
      employerName: employerName.trim() || 'Acme Co.',
      employerVerified: true,
      description: informalPrompt.trim(),
      skills: draft.skills,
      compensation: draft.compensation,
      duration: draft.duration,
      estimatedHours: draft.estimatedHours,
      deadline: draft.deadline,
      workMode: 'Remote',
      location: 'Remote',
      availableDaysNeeded: ['Sat'],
      deliverables: draft.deliverables.map((text, idx) => ({
        id: `del-${Date.now()}-${idx}`,
        text,
        completed: false,
      })),
      aiStructured: true,
    });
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
              { id: 'talent', label: 'Find Talent', icon: Search },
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
            <button className="rounded-full border border-[#E6E2D8] bg-white p-2 text-[#4A5952]">
              <Bell className="h-4 w-4" />
            </button>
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
                  <span>Matched Candidates</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[#18221E]">
                  {candidates.length * 4}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[#6C7A73]">
                  <Wallet className="h-4 w-4 text-[#0F352B]" />
                  <span>Total Escrowed</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-[#18221E]">₹8,500</p>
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
                    Use AI Task Structuring to turn a 1-line idea into a
                    complete project brief.
                  </p>
                </div>
                <button
                  onClick={() => setTab('post')}
                  className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white"
                >
                  Try AI Structuring <ArrowRight className="h-3.5 w-3.5" />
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
                  AI Task Structuring
                </h2>
                <p className="mt-1 text-xs text-[#5D6B65]">
                  Describe what you need in plain language. WorkBridge AI
                  converts it into a clear assignment brief.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B4742]">
                  Business / Employer Name
                </label>
                <input
                  type="text"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#3B4742]">
                    Informal Requirement
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setInformalPrompt(
                          "Voice Note: Need a student for 5 days to organize my shop's Excel billing records."
                        )
                      }
                      className="text-xs font-semibold text-[#0F352B] hover:underline"
                    >
                      🎤 Voice / WhatsApp Note
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInformalPrompt(
                          "I need someone who can manage my shop's Excel records for five days."
                        )
                      }
                      className="text-xs font-semibold text-[#0F352B] hover:underline"
                    >
                      Try Demo Prompt
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  placeholder='e.g., "I need someone who can manage my shop Excel records for five days."'
                  value={informalPrompt}
                  onChange={(e) => setInformalPrompt(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E6E2D8] p-3 text-sm focus:border-[#0F352B] focus:outline-none"
                />
              </div>

              <button
                onClick={handleStructure}
                disabled={!informalPrompt.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F352B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17483B] disabled:bg-slate-300"
              >
                <Sparkles className="h-4 w-4" /> Structure Task with AI
              </button>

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
                    AI-generated draft will appear here
                  </p>
                  <p className="text-xs">
                    Employer approval is required before publishing.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                      AI-Generated Draft – Approval Required
                    </span>
                    <span className="text-xs text-[#6C7A73]">
                      {draft.category}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm font-bold text-[#18221E]"
                  />

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <input
                      type="text"
                      value={draft.duration}
                      onChange={(e) =>
                        setDraft({ ...draft, duration: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                    <input
                      type="text"
                      value={draft.compensation}
                      onChange={(e) =>
                        setDraft({ ...draft, compensation: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                    <input
                      type="text"
                      value={draft.deadline}
                      onChange={(e) =>
                        setDraft({ ...draft, deadline: e.target.value })
                      }
                      className="rounded-xl border border-[#E6E2D8] px-2.5 py-1.5 font-medium"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#6C7A73]">
                      Deliverables
                    </p>
                    <ul className="mt-1 list-disc pl-5 text-xs text-[#3B4742] space-y-1">
                      {draft.deliverables.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={handlePublish}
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
              WorkFit Candidate Recommendations
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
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

            <div className="border-t border-[#E6E2D8] pt-6">
              <h3 className="text-base font-bold text-[#18221E]">
                Student-Offered Services (Two-Way Marketplace)
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="rounded-2xl border border-[#E6E2D8] bg-white p-4 shadow-xs"
                  >
                    <p className="text-xs font-semibold text-[#0F352B]">
                      {srv.studentName}
                    </p>
                    <h4 className="mt-0.5 font-bold text-[#18221E]">
                      {srv.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#5D6B65]">
                      {srv.description}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs font-semibold text-[#18221E]">
                      <span>{srv.pricing}</span>
                      <span>{srv.deliveryTime}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
