import type { JiraIssue, JiraPersonField, JiraUserSummary } from '../types/jira';

export const DEMO_USER: JiraUserSummary = {
  accountId: 'demo-self',
  displayName: 'Alex Rivera',
  emailAddress: 'alex.rivera@fakecorp.example',
};

const COLLABORATORS: JiraPersonField[] = [
  { accountId: 'collab-1', displayName: 'Maya Chen' },
  { accountId: 'collab-2', displayName: 'Jordan Patel' },
  { accountId: 'collab-3', displayName: 'Samira Al-Mansoor' },
  { accountId: 'collab-4', displayName: 'Liam O’Connor' },
  { accountId: 'collab-5', displayName: 'Elena Rostova' },
  { accountId: 'collab-6', displayName: 'Devon Brooks' },
  { accountId: 'collab-7', displayName: 'Priya Nair' },
  { accountId: 'collab-8', displayName: 'Marcus Vance' },
  { accountId: 'collab-9', displayName: 'Hannah Kim' },
];

const PROJECTS = [
  { key: 'CORE', name: 'Core Platform' },
  { key: 'WEB', name: 'Web Experience' },
  { key: 'API', name: 'Gateway & Auth' },
  { key: 'OPS', name: 'Cloud Reliability' },
  { key: 'MOB', name: 'Mobile Apps' },
];

const SAMPLE_SUMMARIES = [
  'Implement OAuth 2.0 3LO token exchange with zero persistence',
  'Fix race condition in webhook retry queue under burst load',
  'Migrate search pagination to cursor-based nextPageToken',
  'Add keyboard navigation and reduced-motion support to story deck',
  'Resolve Safari cookie SameSite behavior during SSO redirect',
  'Instrument OpenTelemetry spans for API gateway latency',
  'Consolidate legacy permission middleware across tenant routes',
  'Audit PII scrubbing in production structured logs',
  'Design bento summary card export in HTML5 canvas',
  'Patch memory leak in WebSocket reconnect handler',
  'Upgrade Node runtime and tighten CSP headers',
  'Refactor rate limiter sliding window for multi-region Redis',
  'Eliminate hydration mismatch on timezone-sensitive dates',
  'Support multi-site cloudId switcher in workspace header',
  'Fix flaky integration test in billing invoice webhook',
];

const LABELS = [
  'security',
  'q3-launch',
  'tech-debt',
  'performance',
  'accessibility',
  'customer-escalation',
  'dx',
];

interface DemoProfile {
  name: string;
  count: number;
  closeRate: number;
  avgCloseDays: number;
  bugChance: number;
  urgentChance: number;
  reporterOnlyChance: number;
  assigneeChance: number;
  minComments: number;
  maxComments: number;
  projectPoolSize: number;
  collaboratorPoolSize: number;
  preferredHourStart: number;
  preferredHourSpan: number;
}

const DEMO_PROFILES: DemoProfile[] = [
  {
    name: 'blitz',
    count: 118,
    closeRate: 0.91,
    avgCloseDays: 1.4,
    bugChance: 0.25,
    urgentChance: 0.1,
    reporterOnlyChance: 0.2,
    assigneeChance: 0.85,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 2,
    collaboratorPoolSize: 4,
    preferredHourStart: 10,
    preferredHourSpan: 6,
  },
  {
    name: 'incident',
    count: 132,
    closeRate: 0.78,
    avgCloseDays: 3.5,
    bugChance: 0.35,
    urgentChance: 0.48,
    reporterOnlyChance: 0.25,
    assigneeChance: 0.8,
    minComments: 1,
    maxComments: 4,
    projectPoolSize: 3,
    collaboratorPoolSize: 5,
    preferredHourStart: 11,
    preferredHourSpan: 8,
  },
  {
    name: 'triage',
    count: 96,
    closeRate: 0.68,
    avgCloseDays: 8.0,
    bugChance: 0.22,
    urgentChance: 0.08,
    reporterOnlyChance: 0.9,
    assigneeChance: 0.18,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 3,
    collaboratorPoolSize: 4,
    preferredHourStart: 11,
    preferredHourSpan: 6,
  },
  {
    name: 'threads',
    count: 104,
    closeRate: 0.72,
    avgCloseDays: 8.0,
    bugChance: 0.18,
    urgentChance: 0.08,
    reporterOnlyChance: 0.35,
    assigneeChance: 0.65,
    minComments: 4,
    maxComments: 9,
    projectPoolSize: 3,
    collaboratorPoolSize: 9,
    preferredHourStart: 12,
    preferredHourSpan: 6,
  },
  {
    name: 'nomad',
    count: 124,
    closeRate: 0.7,
    avgCloseDays: 8.5,
    bugChance: 0.25,
    urgentChance: 0.1,
    reporterOnlyChance: 0.35,
    assigneeChance: 0.76,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 5,
    collaboratorPoolSize: 4,
    preferredHourStart: 11,
    preferredHourSpan: 6,
  },
  {
    name: 'deep_dive',
    count: 68,
    closeRate: 0.46,
    avgCloseDays: 14.0,
    bugChance: 0.15,
    urgentChance: 0.08,
    reporterOnlyChance: 0.3,
    assigneeChance: 0.82,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 2,
    collaboratorPoolSize: 4,
    preferredHourStart: 12,
    preferredHourSpan: 5,
  },
  {
    name: 'dawn_patrol',
    count: 108,
    closeRate: 0.68,
    avgCloseDays: 9.0,
    bugChance: 0.22,
    urgentChance: 0.08,
    reporterOnlyChance: 0.3,
    assigneeChance: 0.82,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 2,
    collaboratorPoolSize: 4,
    preferredHourStart: 7,
    preferredHourSpan: 3,
  },
  {
    name: 'twilight',
    count: 112,
    closeRate: 0.68,
    avgCloseDays: 9.0,
    bugChance: 0.22,
    urgentChance: 0.08,
    reporterOnlyChance: 0.3,
    assigneeChance: 0.82,
    minComments: 0,
    maxComments: 2,
    projectPoolSize: 2,
    collaboratorPoolSize: 4,
    preferredHourStart: 18,
    preferredHourSpan: 4,
  },
];

let lastProfileIndex = -1;

function pickNextDemoProfile(): DemoProfile {
  let idx = Math.floor(Math.random() * DEMO_PROFILES.length);
  if (DEMO_PROFILES.length > 1 && idx === lastProfileIndex) {
    idx = (idx + 1 + Math.floor(Math.random() * (DEMO_PROFILES.length - 1))) % DEMO_PROFILES.length;
  }
  lastProfileIndex = idx;
  return DEMO_PROFILES[idx];
}

export function generateDemoIssues(): JiraIssue[] {
  const profile = pickNextDemoProfile();
  const now = Date.now();
  const msDay = 24 * 60 * 60 * 1000;
  const issues: JiraIssue[] = [];

  const activeCollaborators = COLLABORATORS.slice(0, profile.collaboratorPoolSize);

  for (let i = 0; i < profile.count; i += 1) {
    const project = PROJECTS[Math.floor(Math.random() * profile.projectPoolSize)];
    const issueType =
      Math.random() < profile.bugChance
        ? 'Bug'
        : Math.random() < 0.55
          ? 'Story'
          : 'Task';

    const priority =
      Math.random() < profile.urgentChance
        ? Math.random() < 0.6
          ? 'Highest'
          : 'Critical'
        : Math.random() < 0.5
          ? 'Medium'
          : Math.random() < 0.65
            ? 'High'
            : 'Low';

    // Spread creation over past 350 days, aligning time-of-day to profile
    const createdDaysAgo = Math.floor(Math.random() * 345) + 4;
    const baseDay = new Date(now - createdDaysAgo * msDay);
    baseDay.setHours(
      profile.preferredHourStart + Math.floor(Math.random() * profile.preferredHourSpan),
      Math.floor(Math.random() * 60),
      0,
      0,
    );
    const createdMs = baseDay.getTime();

    // Special hero tickets
    if (i === 12) {
      const heroDays = 190 + Math.floor(Math.random() * 145);
      const heroDate = new Date(now - heroDays * msDay);
      heroDate.setHours(profile.preferredHourStart, 15, 0, 0);
      const heroUpdated = new Date(now - 3 * msDay);
      heroUpdated.setHours(profile.preferredHourStart, 30, 0, 0);
      issues.push({
        id: `demo-${i}`,
        key: `${PROJECTS[Math.min(2, profile.projectPoolSize - 1)].key}-${1100 + i}`,
        fields: {
          summary: 'Migrate legacy monolith session tokens to stateless edge validation',
          created: heroDate.toISOString(),
          updated: heroUpdated.toISOString(),
          resolutiondate: null,
          status: { name: 'In Review', statusCategory: { key: 'indeterminate', name: 'In Progress' } },
          issuetype: { name: 'Story' },
          priority: { name: 'High' },
          project: PROJECTS[Math.min(2, profile.projectPoolSize - 1)],
          assignee: DEMO_USER,
          reporter: COLLABORATORS[0],
          creator: COLLABORATORS[0],
          labels: ['security', 'tech-debt'],
          comment: {
            total: 14,
            comments: [
              { author: COLLABORATORS[0] },
              { author: DEMO_USER },
              { author: COLLABORATORS[1] },
              { author: DEMO_USER },
            ],
          },
        },
      });
      continue;
    }

    if (i === 27) {
      const megaCommentTotal = 22 + Math.floor(Math.random() * 20);
      const resolvedDate = new Date(Math.min(now - 3600 * 1000, createdMs + 9 * msDay));
      resolvedDate.setHours(profile.preferredHourStart, 45, 0, 0);
      issues.push({
        id: `demo-${i}`,
        key: `CORE-1482`,
        fields: {
          summary: 'RFC: Zero-downtime schema migration strategy for multi-tenant billing',
          created: new Date(createdMs).toISOString(),
          updated: resolvedDate.toISOString(),
          resolutiondate: resolvedDate.toISOString(),
          status: { name: 'Done', statusCategory: { key: 'done', name: 'Done' } },
          issuetype: { name: 'Story' },
          priority: { name: 'High' },
          project: PROJECTS[0],
          assignee: DEMO_USER,
          reporter: COLLABORATORS[1],
          creator: COLLABORATORS[1],
          labels: ['architecture', 'q3-launch'],
          comment: {
            total: megaCommentTotal,
            comments: activeCollaborators.slice(0, 4).map((c) => ({ author: c })),
          },
        },
      });
      continue;
    }

    const isClosed = Math.random() < profile.closeRate;
    let durationDays =
      i === 55
        ? 0.2
        : Math.max(0.3, Math.round((Math.random() * profile.avgCloseDays * 1.8 + 0.3) * 10) / 10);

    const resolvedDateObj = isClosed
      ? new Date(Math.min(now - 1000 * 60 * 30, createdMs + durationDays * msDay))
      : null;
    if (resolvedDateObj) {
      resolvedDateObj.setHours(
        profile.preferredHourStart + Math.floor(Math.random() * profile.preferredHourSpan),
        Math.floor(Math.random() * 60),
        0,
        0,
      );
    }

    const updatedDateObj =
      resolvedDateObj ??
      new Date(
        Math.max(
          createdMs,
          now - Math.floor(Math.random() * 25) * msDay,
        ),
      );
    if (!resolvedDateObj) {
      updatedDateObj.setHours(
        profile.preferredHourStart + Math.floor(Math.random() * profile.preferredHourSpan),
        Math.floor(Math.random() * 60),
        0,
        0,
      );
    }

    const commentCount =
      profile.minComments +
      Math.floor(Math.random() * (profile.maxComments - profile.minComments + 1));
    const comments = Array.from({ length: Math.min(commentCount, 6) }, (_, idx) => ({
      author:
        idx % 2 === 0
          ? DEMO_USER
          : activeCollaborators[Math.floor(Math.random() * activeCollaborators.length)],
    }));

    const summaryBase = SAMPLE_SUMMARIES[(i + Math.floor(Math.random() * 5)) % SAMPLE_SUMMARIES.length];
    const pickedLabels = Math.random() < 0.65 ? [LABELS[Math.floor(Math.random() * LABELS.length)]] : [];

    const isAssigned = Math.random() < profile.assigneeChance;
    const isReporter = Math.random() < profile.reporterOnlyChance;

    issues.push({
      id: `demo-${i}`,
      key: `${project.key}-${1000 + i}`,
      fields: {
        summary: summaryBase,
        created: new Date(createdMs).toISOString(),
        updated: updatedDateObj.toISOString(),
        resolutiondate: resolvedDateObj ? resolvedDateObj.toISOString() : null,
        status: isClosed
          ? { name: 'Done', statusCategory: { key: 'done', name: 'Done' } }
          : {
              name: Math.random() < 0.5 ? 'In Progress' : 'To Do',
              statusCategory: { key: 'indeterminate', name: 'In Progress' },
            },
        issuetype: { name: issueType },
        priority: { name: priority },
        project,
        assignee: isAssigned
          ? DEMO_USER
          : activeCollaborators[Math.floor(Math.random() * activeCollaborators.length)],
        reporter: isReporter
          ? DEMO_USER
          : activeCollaborators[Math.floor(Math.random() * activeCollaborators.length)],
        creator: isReporter ? DEMO_USER : activeCollaborators[0],
        labels: pickedLabels,
        comment: {
          total: commentCount,
          comments,
        },
      },
    });
  }

  return issues;
}
