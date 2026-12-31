import type {
  Opportunity,
  OpportunityCategory,
  StudentProfile,
  WorkFitBreakdown,
} from '@/types/workbridge';

/**
 * WorkFit Intelligence:
 * M = 0.40S + 0.25A + 0.20D + 0.15P
 */
export function calculateWorkFit(
  student: StudentProfile,
  opportunity: Opportunity
): WorkFitBreakdown {
  const studentSkillsLower = student.skills.map((s) => s.toLowerCase());
  const reqSkillsLower = opportunity.skills.map((s) => s.toLowerCase());

  // 1. Skill compatibility (S)
  let matchedSkills = 0;
  for (const req of reqSkillsLower) {
    if (
      studentSkillsLower.some(
        (s) => s.trim() === req.trim()
      )
    ) {
      matchedSkills++;
    }
  }
  const skillScore =
    reqSkillsLower.length > 0
      ? Math.round((matchedSkills / reqSkillsLower.length) * 100)
      : 80;

  // 2. Availability compatibility (A)
  const dayOverlap = opportunity.availableDaysNeeded.filter((d) =>
    student.availableDays.includes(d)
  ).length;
  const dayRatio =
    opportunity.availableDaysNeeded.length > 0
      ? dayOverlap / opportunity.availableDaysNeeded.length
      : 1;
  const remainingHours = Math.max(
    0,
    student.weeklyCapacityHours - student.currentWorkloadHours
  );
  const capacityRatio =
    opportunity.estimatedHours > 0
      ? Math.min(1, remainingHours / opportunity.estimatedHours)
      : 1;
  const availabilityScore = Math.round((dayRatio * 0.5 + capacityRatio * 0.5) * 100);

  // 3. Deadline feasibility (D)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(opportunity.deadline)
    ? Date.parse(opportunity.deadline+'T23:59:59') : NaN;
  const weeks = Number.isFinite(date) ? Math.max(0,(date-Date.now())/604800000) : 1;
  const availableBeforeDue = remainingHours * weeks;
  const deadlineScore =
    availableBeforeDue >= opportunity.estimatedHours
      ? 95
      : availableBeforeDue >= opportunity.estimatedHours * 0.6
      ? 75
      : 0;

  // 4. Preference compatibility (P)
  const categoryMatch = !student.preferredCategories.length ? 50 : student.preferredCategories.includes(opportunity.category)
    ? 50
    : 20;
  const modeMatch =
    student.workModePreference === opportunity.workMode ||
    student.workModePreference === 'Hybrid'
      ? 50
      : 25;
  const preferenceScore = categoryMatch + modeMatch;

  const totalScore = Math.round(
    0.4 * skillScore +
      0.25 * availabilityScore +
      0.2 * deadlineScore +
      0.15 * preferenceScore
  );

  const label: WorkFitBreakdown['label'] =
    totalScore >= 85
      ? 'Strong match'
      : totalScore >= 70
      ? 'Good match'
      : totalScore >= 50
      ? 'Moderate match'
      : 'Low match';

  return {
    totalScore,
    label,
    skillScore,
    availabilityScore,
    deadlineScore,
    preferenceScore,
    skillLabel:
      skillScore >= 80 ? 'Excellent' : skillScore >= 50 ? 'Partial' : 'Low',
    availabilityLabel:
      availabilityScore >= 80
        ? 'Compatible'
        : availabilityScore >= 50
        ? 'Tight'
        : 'Limited',
    deadlineLabel:
      deadlineScore >= 80 ? 'Suitable' : deadlineScore >= 60 ? 'Manageable' : 'At Risk',
    preferenceLabel: preferenceScore >= 80 ? 'Aligned' : 'Flexible',
  };
}

export interface StructuredTaskDraft {
  workMode: Opportunity['workMode'];
  location: string;
  days: string[];
  title: string;
  category: OpportunityCategory;
  skills: string[];
  duration: string;
  estimatedHours: number;
  deliverables: string[];
  compensation: string;
  deadline: string;
}

export function structureTask(prompt:string): StructuredTaskDraft {
  const base=template(prompt);
  const amount=prompt.match(/(?:₹|INR|Rs\.?)\s*\d+(?:,\d+)*(?:\.\d+)?/i);
  const hours=prompt.match(/\b(\d{1,4})\s*(hours?|hrs?)\b/i);
  const duration=prompt.match(/\b\d+\s*(days?|weeks?|months?)\b/i);
  const date=prompt.match(/\b\d{4}-\d{2}-\d{2}\b/);
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
    .filter(day=>new RegExp('\\b('+day+'s?|'+day.slice(0,3)+')\\b','i').test(prompt)).map(day=>day.slice(0,3));
  const workMode=/hybrid/i.test(prompt)?'Hybrid':/on[- ]?site/i.test(prompt)?'On-Site':'Remote';
  return {...base,workMode,location:workMode==='Remote'?'Remote':'',days,
    estimatedHours:Number(hours?.[1])||base.estimatedHours,
    compensation:amount?.[0]||base.compensation,duration:duration?.[0]||base.duration,
    deadline:date?.[0]||(duration?'In '+duration[0]:base.deadline),
    category:/tutor|peer learning/i.test(prompt)?'Academic Assist':/part[- ]?time/i.test(prompt)?'Part-Time & Flexible Jobs':base.category};
}

function template(prompt:string):Omit<StructuredTaskDraft,'workMode'|'location'|'days'> {
  const lower = prompt.toLowerCase();

  if (lower.includes('excel') || lower.includes('record') || lower.includes('data') && !lower.includes('python')) {
    return {
      title: 'Excel Records & Data Organization Assistant',
      category: 'One-Time Tasks & Freelance Work',
      skills: ['Excel', 'Data Entry', 'Spreadsheet Formatting'],
      duration: '5 days',
      estimatedHours: 6,
      deliverables: [
        'Clean and categorized Excel workbook',
        'Summary pivot/totals sheet for sales & records',
        'Error-checked entries with consistent formatting',
      ],
      compensation: '₹1,500',
      deadline: 'In 5 days',
    };
  }

  if (lower.includes('react') || lower.includes('website') || lower.includes('frontend')) {
    return {
      title: 'Responsive Frontend Web Development',
      category: 'Startup & Company Projects',
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'UI/UX'],
      duration: '1 week',
      estimatedHours: 10,
      deliverables: [
        'Responsive landing & dashboard pages',
        'Clean, documented React components',
        'Mobile-friendly layout tested across viewports',
      ],
      compensation: '₹4,500',
      deadline: 'Next Friday',
    };
  }

  if (lower.includes('python') || lower.includes('clean') || /\bml\b/.test(lower)) {
    return {
      title: 'Python Data Cleaning & Analysis Script',
      category: 'Startup & Company Projects',
      skills: ['Python', 'Pandas', 'Data Cleaning'],
      duration: '4 days',
      estimatedHours: 5,
      deliverables: [
        'Reusable Python cleaning script',
        'Cleaned CSV/JSON output dataset',
        'Brief summary of anomalies handled',
      ],
      compensation: '₹2,500',
      deadline: 'Next Week',
    };
  }

  if (lower.includes('design') || lower.includes('poster') || lower.includes('logo')) {
    return {
      title: 'Graphic Design & Social Media Creatives',
      category: 'One-Time Tasks & Freelance Work',
      skills: ['Graphic Design', 'Canva', 'Figma'],
      duration: '3 days',
      estimatedHours: 4,
      deliverables: [
        '3 high-resolution social media creatives',
        'Editable source file (Figma/Canva)',
      ],
      compensation: '₹1,200',
      deadline: 'In 3 days',
    };
  }

  return {
    title: prompt.slice(0, 48).trim() || 'Flexible Task Assignment',
    category: 'One-Time Tasks & Freelance Work',
    skills: ['Communication', 'Organization', 'Digital Tools'],
    duration: '3 days',
    estimatedHours: 4,
    deliverables: [
      'Completed primary task output as briefed',
      'Final review & handover summary',
    ],
    compensation: '₹1,000',
    deadline: 'In 3 days',
  };
}
