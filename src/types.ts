export type AppSection =
  | 'overview'
  | 'game'
  | 'news'
  | 'debate'
  | 'profile';

export type HeadlineCategory =
  | 'UK Politics'
  | 'Markets & Economy'
  | 'International';

export interface HeadlineSource {
  title: string;
  uri: string;
}

export interface DailyHeadline {
  id: string;
  category: HeadlineCategory;
  title: string;
  summary: string;
  outlet: string;
  publishedDate: string;
  relevanceNote: string;
  sources: HeadlineSource[];
}

export interface HeadlinesResponse {
  date: string;
  generatedAt: string;
  headlines: DailyHeadline[];
  groundingSources: HeadlineSource[];
}

export type NotificationKind = 'video' | 'debate';

export interface TownHallNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: string;
  scheduledTime?: string;
  isLive?: boolean;
  actionLabel: string;
  actionUrl: string;
  read: boolean;
  fromFirestore?: boolean;
}

export type DebateStatus = 'LIVE STAGE SCHEDULED' | 'OPEN SIGNUP';

export interface DebateMotion {
  id: string;
  topic: string;
  schedule: string;
  status: DebateStatus;
  summary: string;
  order: number;
  fromFirestore?: boolean;
}

export interface NewsPin {
  id: string;
  category: HeadlineCategory;
  title: string;
  summary: string;
  sourceUrl?: string;
  relevanceNote: string;
  createdAt: string;
}

export interface TimelineEntry {
  year: string;
  party: string;
  detail: string;
}

export interface CommentatorEntry {
  region: string;
  names: string;
  focus: string;
}

export interface SiteConfigData {
  creatorName: string;
  handle: string;
  stanceLine: string;
  bioSummary: string;
  tiktokUrl: string;
  debateFormUrl: string;
  discordUrl: string;
  timeline: TimelineEntry[];
  commentators: CommentatorEntry[];
}
