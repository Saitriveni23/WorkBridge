export type UserRole = 'student' | 'employer' | 'academic';

export type OpportunityCategory =
  | 'Part-Time & Flexible Jobs'
  | 'One-Time Tasks & Freelance Work'
  | 'Startup & Company Projects'
  | 'Academic Assist';

export type WorkMode = 'Remote' | 'On-Site' | 'Hybrid';

export type TaskStatus = 'open' | 'in_progress' | 'submitted' | 'completed';

export type PaymentStatus = 'pending' | 'escrow' | 'paid';

export interface DeliverableItem {
  id: string;
  text: string;
  completed: boolean;
}

export type Decision = 'approved' | 'rejected';
export type ApplicationStatus = 'pending' | Decision;
export type Applicant = {
  listingId:string; applicantId:string; name:string; college:string|null;
  title:string; status:ApplicationStatus;
};

export interface Opportunity {
  applicationStatus?: ApplicationStatus | null;
  mine?: boolean;
  applied?: boolean;
  id: string;
  title: string;
  category: OpportunityCategory;
  employerName: string;
  employerVerified: boolean;
  description: string;
  skills: string[];
  compensation: string;
  duration: string;
  estimatedHours: number;
  deadline: string;
  workMode: WorkMode;
  location: string;
  availableDaysNeeded: string[];
  deliverables: DeliverableItem[];
  status: TaskStatus;
  paymentStatus: PaymentStatus;
  assignedStudentId?: string;
  isTeamProject?: boolean;
  teamRoles?: string[];
  aiStructured?: boolean;
}

export interface StudentProfile {
  id: string;
  name: string;
  college: string;
  major: string;
  skills: string[];
  availableDays: string[];
  availableTimeSlots: string;
  weeklyCapacityHours: number;
  currentWorkloadHours: number;
  workModePreference: WorkMode;
  preferredCategories: OpportunityCategory[];
  location: string;
  bio: string;
  verified: boolean;
  rating: number;
}

export interface SkillPassportEntry {
  id: string;
  studentId: string;
  taskTitle: string;
  employerName: string;
  category: OpportunityCategory;
  skillsDemonstrated: string[];
  completionDate: string;
  feedback: string;
  verified: boolean;
  deliverableSummary: string;
}

export interface StudentService {
  category: OpportunityCategory;
  tutorId?: string;
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  description: string;
  skills: string[];
  pricing: string;
  deliveryTime: string;
  rating: number;
}

export interface AcademicRequest {
  id: string;
  requesterName: string;
  subject: string;
  topic: string;
  preferredTime: string;
  budget: string;
  description: string;
  status: 'open' | 'matched' | 'completed';
  matchedTutorName?: string;
}

export interface HackathonEvent {
  id: string;
  title: string;
  organizer: string;
  date: string;
  mode: WorkMode;
  prizePool: string;
  tracks: string[];
  teamSize: string;
  registered: boolean;
}

export interface TechEventVolunteer {
  id: string;
  eventName: string;
  organizer: string;
  role: string;
  date: string;
  location: string;
  stipend: string;
  hours: string;
  applied: boolean;
}

export interface WorkFitBreakdown {
  totalScore: number; // 0-100
  label: 'Strong match' | 'Good match' | 'Moderate match' | 'Low match';
  skillScore: number; // S (0-100)
  availabilityScore: number; // A (0-100)
  deadlineScore: number; // D (0-100)
  preferenceScore: number; // P (0-100)
  skillLabel: string;
  availabilityLabel: string;
  deadlineLabel: string;
  preferenceLabel: string;
}
