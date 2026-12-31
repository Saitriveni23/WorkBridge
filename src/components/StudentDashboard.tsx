'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  GraduationCap,
  Home,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  Opportunity,
  OpportunityCategory,
  SkillPassportEntry,
  StudentProfile,
  StudentService,
} from '@/types/workbridge';
import { calculateWorkFit } from '@/lib/workfit';

type StudentTab = 'home' | 'explore' | 'my-work' | 'passport' | 'profile';

interface StudentDashboardProps {
  student: StudentProfile;
  onUpdateStudent: (updated: StudentProfile) => void;
  opportunities: Opportunity[];
  onAcceptOpportunity: (id: string) => void;
  onToggleDeliverable: (oppId: string, deliverableId: string) => void;
  onSubmitWork: (oppId: string) => void;
  passport: SkillPassportEntry[];
  services: StudentService[];
  onAddService: (srv: Omit<StudentService, 'id' | 'rating'>) => void;
  onSwitchRole: (role: 'landing' | 'student' | 'employer' | 'academic') => void;
}

const CATEGORIES: ('All' | OpportunityCategory)[] = [
  'All',
  'Part-Time & Flexible Jobs',
  'One-Time Tasks & Freelance Work',
  'Startup & Company Projects',
  'Academic Assist',
];

export function StudentDashboard({
  student,
  onUpdateStudent,
  opportunities,
  onAcceptOpportunity,
  onToggleDeliverable,
  onSubmitWork,
  passport,
  services,
  onAddService,
  onSwitchRole,
}: StudentDashboardProps) {
  const [tab, setTab] = useState<StudentTab>('home');
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | OpportunityCategory
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);

  const [showServiceForm, setShowServiceForm] = useState(false);
  const [srvTitle, setSrvTitle] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPricing, setSrvPricing] = useState('From ₹1,500');
  const [newSkill, setNewSkill] = useState('');
  const [examShield, setExamShield] = useState(false);
  const [scopeInput, setScopeInput] = useState('');
  const [scopeAlert, setScopeAlert] = useState<string | null>(null);
  const [passportCopied, setPassportCopied] = useState(false);

  const openOpportunities = opportunities
    .filter((o) => o.status === 'open')
    .filter((o) => !examShield || o.estimatedHours <= 4)
    .filter(
      (o) =>
        !searchQuery.trim() ||
        o.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .map((opp) => ({
      opp,
      fit: calculateWorkFit(student, opp),
    }))
    .sort((a, b) => b.fit.totalScore - a.fit.totalScore);

  const myTasks = opportunities.filter(
    (o) => o.assignedStudentId === student.id && o.status !== 'open'
  );

  const filteredExplore =
    selectedCategory === 'All'
      ? openOpportunities
      : openOpportunities.filter((item) => item.opp.category === selectedCategory);

  const selectedItem = openOpportunities.find(
    (item) => item.opp.id === selectedOppId
  );

  const handleCreateService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvTitle.trim()) return;
    onAddService({
      studentId: student.id,
      studentName: student.name,
      title: srvTitle.trim(),
      description:
        srvDesc.trim() || 'Flexible student service with verified Skill Passport.',
      skills: student.skills.slice(0, 3),
      pricing: srvPricing,
      deliveryTime: '3 days',
    });
    setSrvTitle('');
    setSrvDesc('');
    setShowServiceForm(false);
  };

  const toggleDay = (day: string) => {
    const exists = student.availableDays.includes(day);
    const updatedDays = exists
      ? student.availableDays.filter((d) => d !== day)
      : [...student.availableDays, day];
    onUpdateStudent({ ...student, availableDays: updatedDays });
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    if (!student.skills.includes(newSkill.trim())) {
      onUpdateStudent({
        ...student,
        skills: [...student.skills, newSkill.trim()],
      });
    }
    setNewSkill('');
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] shadow-sm overflow-hidden">
      {/* Dark Forest-Green Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between bg-[#0F352B] p-5 text-white md:flex">
        <div className="space-y-6">
          <button
            onClick={() => onSwitchRole('landing')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#286B56] font-bold text-white">
              W
            </div>
            <span className="text-lg font-bold tracking-tight">WorkBridge</span>
          </button>

          <nav className="space-y-1">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'explore', label: 'Explore', icon: Compass },
              {
                id: 'my-work',
                label: `My Work (${myTasks.length})`,
                icon: Briefcase,
              },
              {
                id: 'passport',
                label: `Skill Passport`,
                icon: Award,
              },
              { id: 'profile', label: 'Profile', icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as StudentTab)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[#1D4D3F] text-white'
                      : 'text-emerald-100/75 hover:bg-[#174236] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}

            <button
              onClick={() => onSwitchRole('academic')}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-emerald-100/75 transition hover:bg-[#174236] hover:text-white"
            >
              <GraduationCap className="h-4 w-4" />
              Academic Assist
            </button>
          </nav>
        </div>

        {/* Go Pro Card */}
        <div className="rounded-2xl bg-[#18473A] p-4">
          <p className="text-xs font-semibold text-amber-300">★ Go Pro</p>
          <p className="mt-1 text-[11px] text-emerald-100/80">
            Unlock priority WorkFit matching & verified badges.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 p-5 sm:p-8 space-y-6">
        {/* Top Search & Bell Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#7A8781]" />
            <input
              type="text"
              placeholder="Search opportunities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-[#E6E2D8] bg-white py-2 pl-10 pr-4 text-sm text-[#18221E] placeholder-[#8C9892] focus:border-[#0F352B] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <button className="rounded-full border border-[#E6E2D8] bg-white p-2 text-[#4A5952] hover:bg-slate-50">
              <Bell className="h-4 w-4" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0F352B] text-xs font-bold text-white">
              {student.name
                .split(' ')
                .map((n) => n[0])
                .join('')}
            </div>
          </div>
        </div>

        {/* HOME TAB */}
        {tab === 'home' && (
          <div className="space-y-6">
            {/* Greeting + Availability Card */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#18221E]">
                  Good Morning, {student.name.split(' ')[0]}! 👋
                </h2>
                <p className="text-sm text-[#5D6B65]">
                  Let&apos;s find work that fits your schedule.
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#E6E2D8] bg-white px-4 py-3 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5F1] text-[#0F352B]">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#6C7A73]">
                    Your Availability
                  </p>
                  <p className="text-sm font-bold text-[#18221E]">
                    5 PM – 8 PM
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    ● Available ({student.availableDays.join(', ')})
                  </p>
                  <button
                    onClick={() => setExamShield(!examShield)}
                    className={`mt-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                      examShield
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#F3F0EA] text-[#5D6B65]'
                    }`}
                  >
                    {examShield
                      ? '🛡️ Exam-Week Shield ON (≤4h tasks)'
                      : 'Enable Exam-Week Shield'}
                  </button>
                </div>
              </div>
            </div>

            {/* WorkFit Intelligence Dark Green Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F352B] to-[#1D5444] p-6 text-white shadow-sm">
              <div className="relative z-10 max-w-lg space-y-2">
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                  <Sparkles className="h-4 w-4" /> WorkFit Intelligence
                </div>
                <p className="text-lg font-medium text-emerald-50">
                  We found {openOpportunities.length} great opportunities for
                  you!
                </p>
                <p className="text-xs text-emerald-100/80">
                  Ranked by M = 0.40S + 0.25A + 0.20D + 0.15P
                </p>
                <button
                  onClick={() => setTab('explore')}
                  className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0F352B] transition hover:bg-emerald-50"
                >
                  View Recommendations <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Recommended for You 3-Column Grid */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#18221E]">
                  Recommended for You
                </h3>
                <button
                  onClick={() => setTab('explore')}
                  className="text-xs font-semibold text-[#0F352B] hover:underline"
                >
                  See all →
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {openOpportunities.slice(0, 3).map(({ opp, fit }) => (
                  <div
                    key={opp.id}
                    onClick={() => setSelectedOppId(opp.id)}
                    className="group cursor-pointer rounded-2xl border border-[#E6E2D8] bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                        ● {fit.totalScore}% match
                      </span>
                      <Bookmark className="h-4 w-4 text-[#8C9892]" />
                    </div>

                    <h4 className="mt-3 line-clamp-2 text-base font-bold text-[#18221E]">
                      {opp.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#6C7A73]">
                      {opp.employerName}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#F1EFE9] pt-3">
                      <span className="text-xs font-semibold text-[#18221E]">
                        {opp.compensation} • {opp.duration} • {opp.workMode}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F352B] text-white transition group-hover:bg-[#1D5444]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* EXPLORE & TWO-WAY MARKETPLACE */}
        {tab === 'explore' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === cat
                      ? 'bg-[#0F352B] text-white'
                      : 'border border-[#E6E2D8] bg-white text-[#4A5952] hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredExplore.map(({ opp, fit }) => (
                <div
                  key={opp.id}
                  onClick={() => setSelectedOppId(opp.id)}
                  className="cursor-pointer rounded-2xl border border-[#E6E2D8] bg-white p-4 shadow-xs transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                      {fit.totalScore}% match
                    </span>
                    <span className="text-[11px] font-medium text-[#6C7A73]">
                      {opp.workMode}
                    </span>
                  </div>
                  <h4 className="mt-2.5 font-bold text-[#18221E]">
                    {opp.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#6C7A73]">
                    {opp.employerName}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#18221E]">
                    <span>{opp.compensation}</span>
                    <span className="text-[#0F352B]">View Details →</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Two-Way Marketplace */}
            <div className="border-t border-[#E6E2D8] pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#18221E]">
                    Two-Way Marketplace – Student Services
                  </h3>
                  <p className="text-xs text-[#5D6B65]">
                    Offer your skills directly so startups and local businesses
                    can hire you.
                  </p>
                </div>
                <button
                  onClick={() => setShowServiceForm(!showServiceForm)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17483B]"
                >
                  <Plus className="h-4 w-4" /> Post a Service
                </button>
              </div>

              {showServiceForm && (
                <form
                  onSubmit={handleCreateService}
                  className="mb-4 grid gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-4 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="e.g., I can build responsive React websites"
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm sm:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder="Pricing (e.g. From ₹1,500)"
                    value={srvPricing}
                    onChange={(e) => setSrvPricing(e.target.value)}
                    className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Short description of deliverables..."
                    value={srvDesc}
                    onChange={(e) => setSrvDesc(e.target.value)}
                    className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F352B] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Publish Service
                  </button>
                </form>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="rounded-2xl border border-[#E6E2D8] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between text-xs text-[#6C7A73]">
                      <span className="font-semibold text-[#0F352B]">
                        {srv.studentName}
                      </span>
                      <span>★ {srv.rating}</span>
                    </div>
                    <h4 className="mt-1 font-bold text-[#18221E]">
                      {srv.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#5D6B65]">
                      {srv.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#18221E]">
                      <span>{srv.pricing}</span>
                      <span className="text-[#6C7A73]">
                        Delivery: {srv.deliveryTime}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MY WORK TAB */}
        {tab === 'my-work' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-2xl border border-[#CBE6D6] bg-[#EBF7F0] p-3.5 text-xs text-[#0F352B]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                <strong>FairWork Protection & Escrow Active:</strong> Agreed
                deliverables, milestone payouts, and deadlines are locked.
              </span>
            </div>

            {/* AI Scope-Creep Guard */}
            <div className="rounded-2xl border border-[#E6E2D8] bg-white p-4 shadow-xs space-y-2">
              <p className="text-xs font-bold text-[#18221E]">
                🛡️ AI Scope-Creep Guard
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder='Paste employer request (e.g. "Can you also build a mobile app?")'
                  value={scopeInput}
                  onChange={(e) => setScopeInput(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E6E2D8] px-3 py-1.5 text-xs"
                />
                <button
                  onClick={() => {
                    if (!scopeInput.trim()) return;
                    setScopeAlert(
                      '⚠️ Scope-Creep Detected: This request is outside the original deliverables. Suggested action: Request a ₹1,000 paid add-on milestone.'
                    );
                  }}
                  className="rounded-full bg-[#0F352B] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Check Scope
                </button>
              </div>
              {scopeAlert && (
                <p className="rounded-xl bg-amber-50 p-2.5 text-xs font-medium text-amber-900">
                  {scopeAlert}
                </p>
              )}
            </div>

            {myTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6D0C4] bg-white p-8 text-center text-sm text-[#6C7A73]">
                No active tasks yet. Accept an opportunity from Home or Explore!
              </div>
            ) : (
              myTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-[#18221E]">
                        {task.title}
                      </h3>
                      <p className="text-xs text-[#6C7A73]">
                        {task.employerName} • {task.compensation} • Due{' '}
                        {task.deadline}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#DDF2E6] px-3 py-1 text-xs font-bold text-[#0F5132]">
                        {task.status.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="rounded-full bg-[#F3F0EA] px-3 py-1 text-xs font-semibold text-[#4A5952]">
                        Payment: {task.paymentStatus.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {task.deliverables.map((d) => (
                      <label
                        key={d.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#F1EFE9] bg-[#FBF9F5] px-3 py-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={d.completed}
                          disabled={task.status !== 'in_progress'}
                          onChange={() => onToggleDeliverable(task.id, d.id)}
                          className="h-4 w-4 rounded accent-[#0F352B]"
                        />
                        <span
                          className={
                            d.completed ? 'line-through text-[#8C9892]' : ''
                          }
                        >
                          {d.text}
                        </span>
                      </label>
                    ))}
                  </div>

                  {task.status === 'in_progress' && (
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={() => onSubmitWork(task.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#17483B]"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Submit Deliverables
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* SKILL PASSPORT TAB */}
        {tab === 'passport' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[#18221E]">
                Verified Skill Passport
              </h2>
              <button
                onClick={() => setPassportCopied(true)}
                className="rounded-full bg-[#0F352B] px-4 py-1.5 text-xs font-semibold text-white"
              >
                {passportCopied
                  ? '✓ Link Copied (workbridge.app/u/triveni)'
                  : 'Share Public Passport'}
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {passport.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-[#0F352B]">
                        {entry.category}
                      </span>
                      <h3 className="mt-0.5 text-base font-bold text-[#18221E]">
                        {entry.taskTitle}
                      </h3>
                      <p className="text-xs text-[#6C7A73]">
                        {entry.employerName} • {entry.completionDate}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#5D6B65]">
                    {entry.deliverableSummary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {entry.skillsDemonstrated.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#F3F0EA] px-2 py-0.5 text-xs font-medium text-[#3B4742]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 rounded-xl bg-[#FBF9F5] p-2.5 text-xs italic text-[#5D6B65]">
                    &ldquo;{entry.feedback}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && (
          <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#18221E]">
                {student.name}
              </h2>
              <p className="text-sm text-[#5D6B65]">
                {student.college} • {student.location}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4742]">
                Skills (live-updates WorkFit scores)
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {student.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-3 py-1 text-xs font-semibold text-[#0F352B]"
                  >
                    {skill}
                    <button
                      onClick={() =>
                        onUpdateStudent({
                          ...student,
                          skills: student.skills.filter((s) => s !== skill),
                        })
                      }
                      className="ml-1 text-[#0F352B]/60 hover:text-[#0F352B]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={addSkill} className="mt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="Add a skill..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  className="rounded-xl border border-[#E6E2D8] px-3 py-1.5 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F352B] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </form>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4742]">
                Available Days
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                  (day) => {
                    const active = student.availableDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'bg-[#0F352B] text-white'
                            : 'bg-[#F3F0EA] text-[#5D6B65]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task Detail Modal (matches bottom-center mockup) */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F352B]">
                {selectedItem.opp.employerName} ✓
              </span>
              <button
                onClick={() => setSelectedOppId(null)}
                className="rounded-full p-1 text-[#6C7A73] hover:bg-[#EAE6DD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3 className="mt-2 text-xl font-bold text-[#18221E]">
              {selectedItem.opp.title}
            </h3>
            <p className="mt-2 text-sm text-[#5D6B65]">
              {selectedItem.opp.description}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#E6E2D8] bg-white p-3 text-center text-xs">
              <div>
                <p className="text-[#6C7A73]">Budget</p>
                <p className="font-bold text-[#18221E]">
                  {selectedItem.opp.compensation}
                </p>
              </div>
              <div>
                <p className="text-[#6C7A73]">Deadline</p>
                <p className="font-bold text-[#18221E]">
                  {selectedItem.opp.duration}
                </p>
              </div>
              <div>
                <p className="text-[#6C7A73]">Work Type</p>
                <p className="font-bold text-[#18221E]">
                  {selectedItem.opp.workMode}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E6E2D8] bg-white p-3.5">
                <p className="text-xs font-bold text-[#18221E]">Requirements</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#4A5952]">
                  {selectedItem.opp.skills.map((s) => (
                    <li key={s} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0F352B]" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#CBE6D6] bg-[#EBF7F0] p-3.5">
                <p className="text-xs font-bold text-[#0F352B]">
                  Why this is recommended?
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#0F5132]">
                  <li>✓ Skills: {selectedItem.fit.skillLabel}</li>
                  <li>✓ Availability: {selectedItem.fit.availabilityLabel}</li>
                  <li>✓ Deadline: {selectedItem.fit.deadlineLabel}</li>
                </ul>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSelectedOppId(null)}
                className="rounded-full border border-[#E6E2D8] bg-white px-4 py-2 text-xs font-semibold text-[#4A5952]"
              >
                Close
              </button>
              <button
                onClick={() => {
                  onAcceptOpportunity(selectedItem.opp.id);
                  setSelectedOppId(null);
                  setTab('my-work');
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-5 py-2 text-xs font-bold text-white hover:bg-[#17483B]"
              >
                Apply Now <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
