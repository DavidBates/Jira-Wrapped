import type { JiraIssue, JiraPersonField, JiraUserSummary } from '../types/jira';

export const DEMO_USER: JiraUserSummary = {
  accountId: 'demo-self',
  displayName: 'Alex Rivera',
  emailAddress: 'alex.rivera@modeacorp.example',
};

const COLLABORATORS: JiraPersonField[] = [
  { accountId: 'collab-1', displayName: 'Maya Chen' },
  { accountId: 'collab-2', displayName: 'Jordan Patel' },
  { accountId: 'collab-3', displayName: 'Samira Al-Mansoor' },
  { accountId: 'collab-4', displayName: 'Liam O’Connor' },
  { accountId: 'collab-5', displayName: 'Elena Rostova' },
];

const PROJECTS = [
  { key: 'CORE', name: 'Core Platform' },
  { key: 'WEB', name: 'Web Experience' },
  { key: 'API', name: 'Gateway & Auth' },
  { key: 'OPS', name: 'Cloud Reliability' },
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

export function generateDemoIssues(): JiraIssue[] {
  const now = Date.now();
  const msDay = 24 * 60 * 60 * 1000;
  const issues: JiraIssue[] = [];

  // Deterministic pseudo-random helper so demo looks crisp & repeatable
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 146; i += 1) {
    const project = PROJECTS[Math.floor(rand() * (i % 5 === 0 ? 4 : 2))];
    const issueTypes = ['Story', 'Bug', 'Bug', 'Task', 'Task', 'Spike'];
    const issueType = issueTypes[Math.floor(rand() * issueTypes.length)];
    const priorities = ['High', 'Medium', 'Medium', 'Low', 'Highest'];
    const priority = priorities[Math.floor(rand() * priorities.length)];

    // Spread creation over past 350 days
    const createdDaysAgo = Math.floor(rand() * 345) + 4;
    const createdMs = now - createdDaysAgo * msDay - Math.floor(rand() * 8) * 3600 * 1000;

    // Make ~79% closed
    const isClosed = i === 12 ? false : i === 27 ? true : rand() < 0.79;
    let durationDays = Math.max(0.3, Math.round((rand() * 14 + 0.5) * 10) / 10);

    // Special hero tickets
    if (i === 12) {
      // Longest open ticket: 284 days!
      const heroCreated = now - 284 * msDay;
      issues.push({
        id: `demo-${i}`,
        key: `${project.key}-${1100 + i}`,
        fields: {
          summary: 'Migrate legacy monolith session tokens to stateless edge validation',
          created: new Date(heroCreated).toISOString(),
          updated: new Date(now - 3 * msDay).toISOString(),
          resolutiondate: null,
          status: { name: 'In Review', statusCategory: { key: 'indeterminate', name: 'In Progress' } },
          issuetype: { name: 'Story' },
          priority: { name: 'High' },
          project: PROJECTS[2],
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
      // Most commented ticket: 34 comments!
      const resolvedMs = createdMs + 9 * msDay;
      issues.push({
        id: `demo-${i}`,
        key: `CORE-1482`,
        fields: {
          summary: 'RFC: Zero-downtime schema migration strategy for multi-tenant billing',
          created: new Date(createdMs).toISOString(),
          updated: new Date(resolvedMs).toISOString(),
          resolutiondate: new Date(resolvedMs).toISOString(),
          status: { name: 'Done', statusCategory: { key: 'done', name: 'Done' } },
          issuetype: { name: 'Story' },
          priority: { name: 'Highest' },
          project: PROJECTS[0],
          assignee: DEMO_USER,
          reporter: COLLABORATORS[1],
          creator: COLLABORATORS[1],
          labels: ['architecture', 'q3-launch'],
          comment: {
            total: 34,
            comments: [
              { author: COLLABORATORS[0] },
              { author: COLLABORATORS[1] },
              { author: DEMO_USER },
              { author: COLLABORATORS[2] },
              { author: DEMO_USER },
              { author: COLLABORATORS[0] },
            ],
          },
        },
      });
      continue;
    }

    if (i === 55) {
      durationDays = 0.2; // Fastest closed (~5 hours)
    }

    const resolvedMs = isClosed ? Math.min(now - 1000 * 60 * 30, createdMs + durationDays * msDay) : null;
    const updatedMs = resolvedMs ?? now - Math.floor(rand() * 25) * msDay;

    const commentCount = Math.floor(rand() * 7);
    const comments = Array.from({ length: Math.min(commentCount, 5) }, (_, idx) => ({
      author: idx % 2 === 0 ? DEMO_USER : COLLABORATORS[Math.floor(rand() * COLLABORATORS.length)],
    }));

    const summaryBase = SAMPLE_SUMMARIES[i % SAMPLE_SUMMARIES.length];
    const pickedLabels = rand() < 0.65 ? [LABELS[Math.floor(rand() * LABELS.length)]] : [];

    issues.push({
      id: `demo-${i}`,
      key: `${project.key}-${1000 + i}`,
      fields: {
        summary: summaryBase,
        created: new Date(createdMs).toISOString(),
        updated: new Date(updatedMs).toISOString(),
        resolutiondate: resolvedMs ? new Date(resolvedMs).toISOString() : null,
        status: isClosed
          ? { name: 'Done', statusCategory: { key: 'done', name: 'Done' } }
          : { name: rand() < 0.5 ? 'In Progress' : 'To Do', statusCategory: { key: 'indeterminate', name: 'In Progress' } },
        issuetype: { name: issueType },
        priority: { name: priority },
        project,
        assignee: rand() < 0.78 ? DEMO_USER : COLLABORATORS[Math.floor(rand() * COLLABORATORS.length)],
        reporter: rand() < 0.35 ? DEMO_USER : COLLABORATORS[Math.floor(rand() * COLLABORATORS.length)],
        creator: DEMO_USER,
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
