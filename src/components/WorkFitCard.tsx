'use client';

import React from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Opportunity, WorkFitBreakdown } from '@/types/workbridge';

interface WorkFitCardProps {
  opportunity: Opportunity;
  workFit?: WorkFitBreakdown;
  onAccept?: (id: string) => void;
  actionLabel?: string;
  disabled?: boolean;
}

export function WorkFitCard({
  opportunity,
  workFit,
  onAccept,
  actionLabel = 'Accept Task',
  disabled = false,
}: WorkFitCardProps) {
  const scoreColor =
    workFit && workFit.totalScore >= 85
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : workFit && workFit.totalScore >= 70
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              {opportunity.category}
            </span>
            {opportunity.aiStructured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                <Sparkles className="h-3 w-3" /> AI Structured
              </span>
            )}
            {opportunity.isTeamProject && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                <Users className="h-3 w-3" /> Team Hiring
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-semibold text-slate-900">
            {opportunity.title}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600">
            <span>{opportunity.employerName}</span>
            {opportunity.employerVerified && (
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </p>
        </div>

        {workFit && (
          <div
            className={`flex flex-col items-end rounded-lg border px-3 py-1.5 ${scoreColor}`}
          >
            <span className="text-lg font-bold leading-none">
              {workFit.totalScore}%
            </span>
            <span className="mt-0.5 text-[11px] font-medium">
              {workFit.label}
            </span>
          </div>
        )}
      </div>

      <p className="mt-3 text-sm text-slate-600">{opportunity.description}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {opportunity.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
          >
            {skill}
          </span>
        ))}
      </div>

      {workFit && (
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-4">
          <div>
            <span className="text-slate-500">Skills</span>
            <p className="font-semibold text-slate-800">
              {workFit.skillLabel} ({workFit.skillScore}%)
            </p>
          </div>
          <div>
            <span className="text-slate-500">Availability</span>
            <p className="font-semibold text-slate-800">
              {workFit.availabilityLabel} ({workFit.availabilityScore}%)
            </p>
          </div>
          <div>
            <span className="text-slate-500">Deadline</span>
            <p className="font-semibold text-slate-800">
              {workFit.deadlineLabel}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Preference</span>
            <p className="font-semibold text-slate-800">
              {workFit.preferenceLabel}
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="font-semibold text-slate-900">
            {opportunity.compensation}
          </span>
          <span className="inline-flex items-center gap-1 text-xs">
            <Clock className="h-3.5 w-3.5" /> {opportunity.duration} (
            {opportunity.estimatedHours}h)
          </span>
          <span className="inline-flex items-center gap-1 text-xs">
            <MapPin className="h-3.5 w-3.5" /> {opportunity.workMode}
          </span>
        </div>

        {onAccept && (
          <button
            onClick={() => onAccept(opportunity.id)}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
