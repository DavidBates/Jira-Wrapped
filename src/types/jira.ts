export interface JiraSite {
  id: string;
  name: string;
  url: string;
  avatarUrl?: string;
}

export interface JiraUserSummary {
  accountId: string;
  displayName: string;
  emailAddress?: string;
  avatarUrl?: string;
}

export interface SessionState {
  authenticated: boolean;
  mode?: 'oauth' | 'token' | 'demo';
  user?: JiraUserSummary;
  sites?: JiraSite[];
  selectedSiteId?: string;
}

export interface AppConfig {
  oauthConfigured: boolean;
  redirectUri: string;
}

export type TimeframeOption =
  | { kind: 'rolling_year'; label: string }
  | { kind: 'calendar_year'; year: number; label: string };

export interface JiraPersonField {
  accountId?: string;
  displayName?: string;
  avatarUrls?: Record<string, string>;
}

export interface JiraCommentItem {
  id?: string;
  author?: JiraPersonField;
  created?: string;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    created: string;
    updated: string;
    resolutiondate?: string | null;
    status?: {
      name: string;
      statusCategory?: {
        key: 'new' | 'indeterminate' | 'done' | string;
        name: string;
      };
    };
    issuetype?: {
      name: string;
      iconUrl?: string;
    };
    priority?: {
      name: string;
    };
    project?: {
      key: string;
      name: string;
    };
    assignee?: JiraPersonField | null;
    reporter?: JiraPersonField | null;
    creator?: JiraPersonField | null;
    comment?: {
      total?: number;
      comments?: JiraCommentItem[];
    };
    labels?: string[];
    components?: Array<{ name: string }>;
  };
}

export interface TicketDigest {
  key: string;
  summary: string;
  projectKey: string;
  projectName: string;
  issueType: string;
  priority: string;
  statusName: string;
  isClosed: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  ageDays: number;
  daysToClose: number | null;
  commentCount: number;
  url: string;
}

export interface MonthlyBucket {
  key: string; // YYYY-MM
  label: string; // e.g. Jan
  fullLabel: string; // e.g. Jan 2026
  created: number;
  closed: number;
  touched: number;
}

export interface CollaboratorStat {
  accountId: string;
  displayName: string;
  avatarUrl?: string;
  interactions: number;
}

export interface CategoryStat {
  name: string;
  key?: string;
  count: number;
  percent: number;
}

export interface PersonaResult {
  title: string;
  tagline: string;
  description: string;
  accentGradient: string;
}

export interface WrappedStats {
  user: JiraUserSummary;
  siteName: string;
  siteUrl: string;
  timeframeLabel: string;
  isDemo: boolean;
  truncatedAtLimit: boolean;
  totalTickets: number;
  closedTickets: number;
  openTickets: number;
  completionRate: number;
  assignedCount: number;
  reportedCount: number;
  avgDaysToClose: number | null;
  medianDaysToClose: number | null;
  fastestClosed: TicketDigest | null;
  longestOpen: TicketDigest | null;
  longestLifecycle: TicketDigest | null;
  totalComments: number;
  myCommentsCount: number;
  mostCommented: TicketDigest | null;
  topCollaborators: CollaboratorStat[];
  monthlyActivity: MonthlyBucket[];
  peakMonth: MonthlyBucket | null;
  busiestWeekday: { day: string; count: number };
  weekdayDistribution: Array<{ day: string; short: string; count: number }>;
  peakDay: { dateLabel: string; count: number } | null;
  timeStyle: { label: string; detail: string };
  projects: CategoryStat[];
  issueTypes: CategoryStat[];
  priorities: CategoryStat[];
  topLabels: CategoryStat[];
  persona: PersonaResult;
  tickets: TicketDigest[];
}
