export type ProgressStatus = "Planned" | "In Progress" | "Completed";
export type Visibility = "public" | "private";
export type ProjectStatus = "Ongoing" | "Completed" | "On Hold";
export type SessionStatus = "active" | "ended";
export type EmailStatus = "pending" | "sent" | "failed" | "skipped";

export interface IExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  current?: boolean;
}

export interface IAchievementItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface ISocialLinks {
  github?: string;
  linkedin?: string;
  twitter?: string;
  website?: string;
}

export interface IProfileData {
  _id?: string;
  slug: string;
  name: string;
  headline: string;
  intro: string;
  about: string;
  avatarUrl: string;
  location: string;
  email: string;
  phone?: string;
  skills: string[];
  experience: IExperienceItem[];
  achievements: IAchievementItem[];
  socialLinks: ISocialLinks;
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
  updatedAt?: string;
}

export interface IProgressItem {
  _id: string;
  title: string;
  description: string;
  date: string;
  status: ProgressStatus;
  category: string;
  tags: string[];
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
}

export interface IProjectItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  techStack: string[];
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  liveUrl?: string;
  githubUrl?: string;
  coverImage?: string;
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
}

export interface IVisitorItem {
  _id: string;
  name: string;
  email: string;
  consentAt: string;
  firstSeenAt: string;
  lastSeenAt: string;
  visitCount: number;
  lastSessionDurationSec?: number;
  lastEmailStatus?: EmailStatus;
}

export interface IVisitSessionItem {
  _id: string;
  visitorId: string | { _id: string; name: string; email: string };
  startedAt: string;
  lastActivityAt: string;
  endedAt?: string;
  status: SessionStatus;
  endReason?: string;
  thankYouSentAt?: string;
  viewedSections: string[];
  durationSec?: number;
}

export interface IEmailLogItem {
  _id: string;
  visitorId: string | { _id: string; name: string; email: string };
  sessionId: string;
  recipientEmail: string;
  subject: string;
  status: EmailStatus;
  providerMessageId?: string;
  sentAt?: string;
  errorMessage?: string;
  retryCount: number;
  createdAt: string;
}
