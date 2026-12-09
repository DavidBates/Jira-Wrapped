import type {
  CategoryStat,
  CollaboratorStat,
  DynamicInsights,
  JiraIssue,
  JiraUserSummary,
  MonthlyBucket,
  PersonaResult,
  TicketDigest,
  TimeframeOption,
  UnlockedBadge,
  WrappedStats,
} from '../types/jira';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function monthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildMonthlyBuckets(timeframe: TimeframeOption, now: Date): MonthlyBucket[] {
  const buckets: MonthlyBucket[] = [];
  if (timeframe.kind === 'calendar_year') {
    for (let m = 0; m < 12; m += 1) {
      const d = new Date(timeframe.year, m, 1);
      buckets.push({
        key: monthKey(d),
        label: d.toLocaleString('en-US', { month: 'short' }),
        fullLabel: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
        created: 0,
        closed: 0,
        touched: 0,
      });
    }
    return buckets;
  }

  for (let offset = 11; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.push({
      key: monthKey(d),
      label: d.toLocaleString('en-US', { month: 'short' }),
      fullLabel: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      created: 0,
      closed: 0,
      touched: 0,
    });
  }
  return buckets;
}

function toCategoryStats(map: Map<string, { count: number; key?: string }>, total: number): CategoryStat[] {
  if (total === 0) return [];
  return Array.from(map.entries())
    .map(([name, val]) => ({
      name,
      key: val.key,
      count: val.count,
      percent: Math.round((val.count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

interface PersonaSignals {
  totalTickets: number;
  closedTickets: number;
  completionRate: number;
  assignedCount: number;
  reportedCount: number;
  avgCommentsPerTicket: number;
  medianDaysToClose: number | null;
  projectCount: number;
  bugRatio: number;
  storyEpicRatio: number;
  urgentRatio: number;
  collaboratorCount: number;
  timeBucket: 'morning' | 'workday' | 'evening';
}

function computePersona(sig: PersonaSignals): PersonaResult {
  const {
    totalTickets,
    closedTickets,
    completionRate,
    assignedCount,
    reportedCount,
    avgCommentsPerTicket,
    medianDaysToClose,
    projectCount,
    bugRatio,
    storyEpicRatio,
    urgentRatio,
    collaboratorCount,
    timeBucket,
  } = sig;

  if (totalTickets === 0) {
    return {
      id: 'ghost',
      title: 'The Ghost of Jira Past',
      emoji: '👻',
      tagline: 'Inbox zero, board zero.',
      description: 'No tickets matched this window, either a very peaceful year or another site awaits.',
      accentGradient: 'from-slate-400 to-zinc-500',
      archetype: 'Explorer',
    };
  }

  const assignedRatio = assignedCount / totalTickets;
  const reportedRatio = reportedCount / totalTickets;

  if (closedTickets >= 15 && completionRate >= 85 && medianDaysToClose !== null && medianDaysToClose <= 2.5) {
    return {
      id: 'blitz_closer',
      title: 'The Blitz Closer',
      emoji: '⚡',
      tagline: 'Blink and it is already in Done.',
      description: `An ${completionRate}% close rate at a ${medianDaysToClose}-day median turnaround, your tickets barely touched the sprint board.`,
      accentGradient: 'from-emerald-300 via-teal-400 to-cyan-400',
      archetype: 'Closer',
    };
  }

  if (urgentRatio >= 0.28 && totalTickets >= 10) {
    return {
      id: 'incident_commander',
      title: 'The Incident Commander',
      emoji: '🚨',
      tagline: 'First into the fire, calm under pressure.',
      description: `${Math.round(urgentRatio * 100)}% of your tickets were High/Highest priority, when things got hot, your name was on the call.`,
      accentGradient: 'from-rose-400 via-red-500 to-amber-400',
      archetype: 'Closer',
    };
  }

  if (bugRatio >= 0.4 && completionRate >= 55) {
    return {
      id: 'bug_exterminator',
      title: 'The Bug Exterminator',
      emoji: '🐞',
      tagline: 'No edge case survives your watch.',
      description: `${Math.round(bugRatio * 100)}% of your year was dedicated to hunting down defects and leaving production cleaner than you found it.`,
      accentGradient: 'from-rose-400 via-orange-400 to-amber-300',
      archetype: 'Builder',
    };
  }

  if (reportedRatio >= 0.6 && assignedRatio < 0.45 && totalTickets >= 10) {
    return {
      id: 'triage_orchestrator',
      title: 'The Triage Orchestrator',
      emoji: '🧭',
      tagline: 'Turning chaos into crisp, actionable tickets.',
      description: `You filed or originated ${reportedCount} tickets across ${projectCount} ${projectCount === 1 ? 'project' : 'projects'}, keeping teams aligned on what matters next.`,
      accentGradient: 'from-sky-400 via-indigo-400 to-violet-400',
      archetype: 'Triage',
    };
  }

  if (storyEpicRatio >= 0.55 && reportedRatio >= 0.42) {
    return {
      id: 'scope_sculptor',
      title: 'The Scope Sculptor',
      emoji: '🏛️',
      tagline: 'Big arcs, clean specs, clear milestones.',
      description: `Over half your year revolved around Stories and Epics, shaping features from rough idea to shipped reality.`,
      accentGradient: 'from-indigo-400 via-purple-400 to-pink-400',
      archetype: 'Triage',
    };
  }

  if (avgCommentsPerTicket >= 4.5) {
    return {
      id: 'thread_architect',
      title: 'The Thread Architect',
      emoji: '💬',
      tagline: 'Where context lives and decisions happen.',
      description: `Averaging ${avgCommentsPerTicket.toFixed(1)} comments per ticket, you turned Jira threads into async alignment superpowers.`,
      accentGradient: 'from-cyan-300 via-sky-400 to-indigo-400',
      archetype: 'Connector',
    };
  }

  if (collaboratorCount >= 8 && avgCommentsPerTicket >= 2) {
    return {
      id: 'squad_connector',
      title: 'The Squad Connector',
      emoji: '🤝',
      tagline: 'Every thread had your team in sync.',
      description: `You collaborated alongside ${collaboratorCount} teammates across the board, bridging reviewers, reporters, and builders.`,
      accentGradient: 'from-fuchsia-400 via-pink-400 to-rose-400',
      archetype: 'Connector',
    };
  }

  if (closedTickets >= 20 && completionRate >= 75 && avgCommentsPerTicket <= 1.4) {
    return {
      id: 'silent_assassin',
      title: 'The Silent Assassin',
      emoji: '🥷',
      tagline: 'Zero drama. Maximum throughput.',
      description: `${closedTickets} tickets closed with minimal comment noise, you read the spec, shipped the fix, and moved on.`,
      accentGradient: 'from-slate-200 via-sky-300 to-emerald-300',
      archetype: 'Closer',
    };
  }

  if (completionRate >= 75 && medianDaysToClose !== null && medianDaysToClose <= 6) {
    return {
      id: 'velocity_closer',
      title: 'The Velocity Closer',
      emoji: '🚀',
      tagline: 'Picked up, shipped, moved to Done.',
      description: `With a ${completionRate}% close rate and a ${medianDaysToClose}-day median turnaround, tickets rarely gathered dust on your watch.`,
      accentGradient: 'from-emerald-300 via-teal-400 to-sky-400',
      archetype: 'Closer',
    };
  }

  if (projectCount >= 4) {
    return {
      id: 'cross_project_nomad',
      title: 'The Cross-Project Nomad',
      emoji: '🗺️',
      tagline: 'Every board knows your name.',
      description: `You roamed across ${projectCount} distinct Jira projects this year, jumping in wherever an extra pair of hands moved the needle.`,
      accentGradient: 'from-violet-400 via-fuchsia-400 to-pink-400',
      archetype: 'Explorer',
    };
  }

  if (totalTickets >= 140) {
    return {
      id: 'backlog_titan',
      title: 'The Backlog Titan',
      emoji: '🏋️',
      tagline: 'Carrying entire sprints on your shoulders.',
      description: `${totalTickets} tickets touched in a single window, your Jira tab definitely earned permanent pinned status.`,
      accentGradient: 'from-amber-300 via-orange-400 to-rose-400',
      archetype: 'Builder',
    };
  }

  if (timeBucket === 'evening' && closedTickets >= 10) {
    return {
      id: 'after_hours_maverick',
      title: 'The Twilight Shipper',
      emoji: '🌙',
      tagline: 'When the Slack pings quiet down, the tickets close.',
      description: `Your biggest wave of Jira activity landed late afternoon into the evening, peak deep-focus energy.`,
      accentGradient: 'from-indigo-400 via-violet-400 to-fuchsia-400',
      archetype: 'Builder',
    };
  }

  if (timeBucket === 'morning' && closedTickets >= 10) {
    return {
      id: 'dawn_patrol',
      title: 'The Dawn Patrol Shipper',
      emoji: '🌅',
      tagline: 'Clearing the board before standup.',
      description: `Most of your updates fired before 11:00 AM, bringing morning coffee and Done statuses to every sprint.`,
      accentGradient: 'from-amber-300 via-yellow-300 to-sky-400',
      archetype: 'Closer',
    };
  }

  if (totalTickets <= 15) {
    return {
      id: 'selective_specialist',
      title: 'The Precision Specialist',
      emoji: '🎯',
      tagline: 'Fewer tickets, surgical impact.',
      description: `You stayed laser-focused on ${totalTickets} targeted tickets rather than spreading thin across noisy boards.`,
      accentGradient: 'from-teal-300 via-cyan-400 to-blue-400',
      archetype: 'Explorer',
    };
  }

  if (completionRate >= 62) {
    return {
      id: 'steady_shipper',
      title: 'The Steady Shipper',
      emoji: '⚙️',
      tagline: 'Consistent momentum, week after week.',
      description: `You kept the flywheel turning with a ${completionRate}% close rate across ${totalTickets} tickets.`,
      accentGradient: 'from-amber-300 via-orange-400 to-pink-400',
      archetype: 'Builder',
    };
  }

  return {
    id: 'deep_dive_builder',
    title: 'The Deep-Dive Builder',
    emoji: '🔬',
    tagline: 'Tackling the meaty, multi-sprint problems.',
    description: `You leaned into complex, long-horizon work across ${totalTickets} tickets that demanded patience and deep context.`,
    accentGradient: 'from-indigo-400 via-purple-400 to-fuchsia-400',
    archetype: 'Builder',
  };
}

function computeBadges(params: {
  totalTickets: number;
  closedTickets: number;
  completionRate: number;
  medianDaysToClose: number | null;
  fastestClosed: TicketDigest | null;
  longestOpen: TicketDigest | null;
  mostCommented: TicketDigest | null;
  projectCount: number;
  collaboratorCount: number;
  timeBucket: 'morning' | 'workday' | 'evening';
  peakDayCount: number;
}): UnlockedBadge[] {
  const badges: UnlockedBadge[] = [];

  if (params.fastestClosed && params.fastestClosed.daysToClose !== null && params.fastestClosed.daysToClose <= 1) {
    badges.push({
      id: 'same-day-fix',
      title: 'Same-Day Fixer',
      subtitle: `${params.fastestClosed.key} closed in ${params.fastestClosed.daysToClose}d`,
      tone: 'emerald',
    });
  }

  if (params.longestOpen && params.longestOpen.ageDays >= 90) {
    badges.push({
      id: 'long-haul-keeper',
      title: 'Marathon Survivor',
      subtitle: `${params.longestOpen.key} open ${params.longestOpen.ageDays}d`,
      tone: 'amber',
    });
  }

  if (params.mostCommented && params.mostCommented.commentCount >= 10) {
    badges.push({
      id: 'megathread-host',
      title: 'Megathread Host',
      subtitle: `${params.mostCommented.commentCount} comments on ${params.mostCommented.key}`,
      tone: 'fuchsia',
    });
  }

  if (params.projectCount >= 3) {
    badges.push({
      id: 'board-hopper',
      title: 'Multi-Board Traveler',
      subtitle: `Active across ${params.projectCount} projects`,
      tone: 'violet',
    });
  }

  if (params.peakDayCount >= 5) {
    badges.push({
      id: 'spike-day',
      title: 'Sprint Surge',
      subtitle: `${params.peakDayCount} ticket updates in one day`,
      tone: 'rose',
    });
  }

  if (params.completionRate >= 80 && params.closedTickets >= 10) {
    badges.push({
      id: 'finisher',
      title: '80%+ Club',
      subtitle: `${params.completionRate}% completion rate`,
      tone: 'emerald',
    });
  }

  if (params.collaboratorCount >= 5) {
    badges.push({
      id: 'team-player',
      title: 'Team Catalyst',
      subtitle: `${params.collaboratorCount} active collaborators`,
      tone: 'sky',
    });
  }

  if (params.timeBucket === 'morning') {
    badges.push({
      id: 'early-bird',
      title: 'Before-Standup Energy',
      subtitle: 'Peak updates before 11 AM',
      tone: 'amber',
    });
  } else if (params.timeBucket === 'evening') {
    badges.push({
      id: 'night-owl',
      title: 'Twilight Coder',
      subtitle: 'Peak updates after 5 PM',
      tone: 'violet',
    });
  }

  return badges.slice(0, 4);
}

function buildInsights(params: {
  totalTickets: number;
  closedTickets: number;
  openTickets: number;
  completionRate: number;
  medianDaysToClose: number | null;
  longestOpen: TicketDigest | null;
  longestLifecycle: TicketDigest | null;
  mostCommented: TicketDigest | null;
  totalComments: number;
  peakMonth: MonthlyBucket | null;
  busiestWeekday: string;
  projects: CategoryStat[];
  assignedCount: number;
  reportedCount: number;
}): DynamicInsights {
  const {
    totalTickets,
    closedTickets,
    openTickets,
    completionRate,
    medianDaysToClose,
    longestOpen,
    longestLifecycle,
    mostCommented,
    totalComments,
    peakMonth,
    busiestWeekday,
    projects,
    assignedCount,
    reportedCount,
  } = params;

  let velocityNote = `Out of ${totalTickets} tickets you touched, ${completionRate}% reached Done (${openTickets} still active).`;
  if (completionRate >= 85 && closedTickets >= 10) {
    velocityNote = `Clinical finish: ${completionRate}% of your ${totalTickets} tickets crossed the finish line${medianDaysToClose !== null ? ` with a ${medianDaysToClose}-day median` : ''}.`;
  } else if (openTickets > closedTickets && totalTickets > 0) {
    velocityNote = `You closed ${closedTickets} tickets while ${openTickets} larger bets stayed active in flight.`;
  }

  const slowBurn = longestOpen || longestLifecycle;
  let slowBurnNote = 'No tickets were available to measure open age.';
  if (longestOpen) {
    slowBurnNote =
      longestOpen.ageDays >= 180
        ? `A true multi-quarter legend, ${longestOpen.key} has been alive for ${longestOpen.ageDays} days and counting.`
        : `Your oldest open ticket on the board right now (${longestOpen.ageDays} days old).`;
  } else if (slowBurn) {
    slowBurnNote = `Inbox zero achieved! Even your longest-running ticket (${slowBurn.key}) eventually bowed out after ${slowBurn.ageDays} days.`;
  }

  let commentNote = `None of your tickets in this window accumulated comments, clean execution, zero bikeshedding.`;
  if (mostCommented) {
    commentNote =
      mostCommented.commentCount >= 20
        ? `Certified mega-thread: ${mostCommented.key} sparked ${mostCommented.commentCount} comments out of ${totalComments} total across your year.`
        : `Your liveliest thread out of ${totalComments} total comments across all your tickets.`;
  }

  const rhythmNote = peakMonth
    ? `${peakMonth.fullLabel} led your calendar with ${peakMonth.touched} updates and ${peakMonth.closed} closures, and ${busiestWeekday}s were your power day.`
    : `${busiestWeekday}s stood out as your most active day of the week.`;

  const topProj = projects[0];
  let footprintNote = 'Your project footprint across the year.';
  if (topProj) {
    footprintNote =
      reportedCount > assignedCount
        ? `${topProj.name} took ${topProj.percent}% of your focus, while you originated ${reportedCount} tickets overall.`
        : `${topProj.name} was home base (${topProj.percent}% of your tickets), with ${assignedCount} tickets assigned directly to you.`;
  }

  return {
    velocityNote,
    slowBurnNote,
    commentNote,
    rhythmNote,
    footprintNote,
  };
}

export function computeWrappedStats(params: {
  issues: JiraIssue[];
  user: JiraUserSummary;
  siteName: string;
  siteUrl: string;
  timeframe: TimeframeOption;
  isDemo: boolean;
  truncatedAtLimit: boolean;
}): WrappedStats {
  const { issues, user, siteName, siteUrl, timeframe, isDemo, truncatedAtLimit } = params;
  const now = new Date();
  const baseSiteUrl = siteUrl.replace(/\/+$/, '');

  const windowStart =
    timeframe.kind === 'calendar_year'
      ? new Date(timeframe.year, 0, 1)
      : new Date(now.getTime() - 365 * MS_PER_DAY);
  const windowEnd =
    timeframe.kind === 'calendar_year'
      ? new Date(timeframe.year, 11, 31, 23, 59, 59, 999)
      : now;

  const monthlyBuckets = buildMonthlyBuckets(timeframe, now);
  const monthMap = new Map(monthlyBuckets.map((b) => [b.key, b]));

  const weekdayCounts = new Array<number>(7).fill(0);
  const dayCounts = new Map<string, { label: string; count: number }>();
  const hourBuckets = { morning: 0, workday: 0, evening: 0 };

  const projectMap = new Map<string, { count: number; key?: string }>();
  const issueTypeMap = new Map<string, { count: number }>();
  const priorityMap = new Map<string, { count: number }>();
  const labelMap = new Map<string, { count: number }>();
  const collaboratorMap = new Map<string, CollaboratorStat>();

  let assignedCount = 0;
  let reportedCount = 0;
  let totalComments = 0;
  let myCommentsCount = 0;

  const closeDurations: number[] = [];
  const digests: TicketDigest[] = [];

  const recordCollaborator = (
    person: { accountId?: string; displayName?: string; avatarUrls?: Record<string, string> } | null | undefined,
  ) => {
    if (!person?.accountId || person.accountId === user.accountId) return;
    const existing = collaboratorMap.get(person.accountId);
    if (existing) {
      existing.interactions += 1;
    } else {
      collaboratorMap.set(person.accountId, {
        accountId: person.accountId,
        displayName: person.displayName || 'Teammate',
        avatarUrl: person.avatarUrls?.['48x48'] || person.avatarUrls?.['32x32'],
        interactions: 1,
      });
    }
  };

  for (const issue of issues) {
    const f = issue.fields;
    const createdDate = new Date(f.created);
    const updatedDate = new Date(f.updated);
    const isDoneCategory = f.status?.statusCategory?.key === 'done';
    const isClosed = Boolean(f.resolutiondate) || isDoneCategory;
    const resolvedIso = f.resolutiondate || (isDoneCategory ? f.updated : null);
    const resolvedDate = resolvedIso ? new Date(resolvedIso) : null;

    const endForAge = resolvedDate ?? now;
    const ageDays = Math.max(0, Math.round((endForAge.getTime() - createdDate.getTime()) / MS_PER_DAY));
    const daysToClose =
      isClosed && resolvedDate
        ? Math.max(0.1, Math.round(((resolvedDate.getTime() - createdDate.getTime()) / MS_PER_DAY) * 10) / 10)
        : null;

    if (daysToClose !== null) {
      closeDurations.push(daysToClose);
    }

    if (f.assignee?.accountId === user.accountId) assignedCount += 1;
    if (f.reporter?.accountId === user.accountId || f.creator?.accountId === user.accountId) {
      reportedCount += 1;
    }

    recordCollaborator(f.assignee);
    recordCollaborator(f.reporter);

    const commentTotal = f.comment?.total ?? f.comment?.comments?.length ?? 0;
    totalComments += commentTotal;
    for (const c of f.comment?.comments || []) {
      if (c.author?.accountId === user.accountId) {
        myCommentsCount += 1;
      } else {
        recordCollaborator(c.author);
      }
    }

    const projectName = f.project?.name || f.project?.key || 'Unknown Project';
    const projectEntry = projectMap.get(projectName);
    projectMap.set(projectName, {
      count: (projectEntry?.count ?? 0) + 1,
      key: f.project?.key,
    });

    const typeName = f.issuetype?.name || 'Task';
    issueTypeMap.set(typeName, { count: (issueTypeMap.get(typeName)?.count ?? 0) + 1 });

    const priorityName = f.priority?.name || 'None';
    priorityMap.set(priorityName, { count: (priorityMap.get(priorityName)?.count ?? 0) + 1 });

    for (const lbl of f.labels || []) {
      labelMap.set(lbl, { count: (labelMap.get(lbl)?.count ?? 0) + 1 });
    }

    if (createdDate >= windowStart && createdDate <= windowEnd) {
      const mBucket = monthMap.get(monthKey(createdDate));
      if (mBucket) mBucket.created += 1;
    }

    if (resolvedDate && resolvedDate >= windowStart && resolvedDate <= windowEnd) {
      const mBucket = monthMap.get(monthKey(resolvedDate));
      if (mBucket) mBucket.closed += 1;
    }

    const activityDate =
      resolvedDate && resolvedDate >= windowStart && resolvedDate <= windowEnd
        ? resolvedDate
        : updatedDate;

    if (activityDate >= windowStart && activityDate <= windowEnd) {
      const mBucket = monthMap.get(monthKey(activityDate));
      if (mBucket) mBucket.touched += 1;

      weekdayCounts[activityDate.getDay()] += 1;
      const dKey = dayKey(activityDate);
      const prevDay = dayCounts.get(dKey);
      dayCounts.set(dKey, {
        label: activityDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        count: (prevDay?.count ?? 0) + 1,
      });

      const hr = activityDate.getHours();
      if (hr < 11) hourBuckets.morning += 1;
      else if (hr < 17) hourBuckets.workday += 1;
      else hourBuckets.evening += 1;
    }

    digests.push({
      key: issue.key,
      summary: f.summary,
      projectKey: f.project?.key || issue.key.split('-')[0] || 'JIRA',
      projectName,
      issueType: typeName,
      priority: priorityName,
      statusName: f.status?.name || (isClosed ? 'Done' : 'In Progress'),
      isClosed,
      createdAt: f.created,
      updatedAt: f.updated,
      resolvedAt: resolvedIso,
      ageDays,
      daysToClose,
      commentCount: commentTotal,
      url: `${baseSiteUrl}/browse/${issue.key}`,
    });
  }

  const totalTickets = digests.length;
  const closedTicketsList = digests.filter((t) => t.isClosed);
  const openTicketsList = digests.filter((t) => !t.isClosed);
  const closedTickets = closedTicketsList.length;
  const openTickets = openTicketsList.length;
  const completionRate = totalTickets > 0 ? Math.round((closedTickets / totalTickets) * 100) : 0;

  closeDurations.sort((a, b) => a - b);
  const avgDaysToClose =
    closeDurations.length > 0
      ? Math.round((closeDurations.reduce((sum, d) => sum + d, 0) / closeDurations.length) * 10) / 10
      : null;
  const medianDaysToClose =
    closeDurations.length > 0 ? closeDurations[Math.floor(closeDurations.length / 2)] : null;

  const fastestClosed =
    closedTicketsList
      .filter((t) => t.daysToClose !== null)
      .sort((a, b) => (a.daysToClose ?? 0) - (b.daysToClose ?? 0))[0] ?? null;

  const longestOpen = openTicketsList.sort((a, b) => b.ageDays - a.ageDays)[0] ?? null;
  const longestLifecycle = [...digests].sort((a, b) => b.ageDays - a.ageDays)[0] ?? null;

  const mostCommented =
    [...digests].filter((t) => t.commentCount > 0).sort((a, b) => b.commentCount - a.commentCount)[0] ??
    null;

  const peakMonth =
    [...monthlyBuckets].sort((a, b) => b.touched + b.closed - (a.touched + a.closed))[0] ?? null;

  const weekdayDistribution = WEEKDAYS.map((day, idx) => ({
    day,
    short: WEEKDAYS_SHORT[idx],
    count: weekdayCounts[idx],
  }));

  const busiestWeekday = [...weekdayDistribution].sort((a, b) => b.count - a.count)[0] || {
    day: 'Wednesday',
    count: 0,
  };

  let peakDay: { dateLabel: string; count: number } | null = null;
  for (const val of dayCounts.values()) {
    if (!peakDay || val.count > peakDay.count) {
      peakDay = { dateLabel: val.label, count: val.count };
    }
  }

  let timeStyle: { label: string; detail: string; bucket: 'morning' | 'workday' | 'evening' } = {
    label: 'Peak-Hours Operator',
    detail: 'Most of your ticket updates landed smoothly during core working hours.',
    bucket: 'workday',
  };
  if (hourBuckets.morning > hourBuckets.workday && hourBuckets.morning >= hourBuckets.evening) {
    timeStyle = {
      label: 'Morning Momentum',
      detail: 'You knocked out your biggest wave of Jira activity before 11:00 AM.',
      bucket: 'morning',
    };
  } else if (hourBuckets.evening > hourBuckets.workday && hourBuckets.evening > hourBuckets.morning) {
    timeStyle = {
      label: 'After-Hours Closer',
      detail: 'A huge chunk of your tickets wrapped up late afternoon or in the evening.',
      bucket: 'evening',
    };
  }

  const projects = toCategoryStats(projectMap, totalTickets);
  const issueTypes = toCategoryStats(issueTypeMap, totalTickets);
  const priorities = toCategoryStats(priorityMap, totalTickets);
  const topLabels = toCategoryStats(labelMap, totalTickets).slice(0, 6);

  const allCollaborators = Array.from(collaboratorMap.values()).sort(
    (a, b) => b.interactions - a.interactions,
  );
  const topCollaborators = allCollaborators.slice(0, 5);

  const bugCount = issueTypes
    .filter((t) => /bug|defect|incident/i.test(t.name))
    .reduce((sum, t) => sum + t.count, 0);

  const storyEpicCount = issueTypes
    .filter((t) => /story|epic|initiative|feature/i.test(t.name))
    .reduce((sum, t) => sum + t.count, 0);

  const urgentCount = priorities
    .filter((p) => /\b(highest|critical|blocker|p0|p1)\b/i.test(p.name))
    .reduce((sum, p) => sum + p.count, 0);

  const persona = computePersona({
    totalTickets,
    closedTickets,
    completionRate,
    assignedCount,
    reportedCount,
    avgCommentsPerTicket: totalTickets > 0 ? totalComments / totalTickets : 0,
    medianDaysToClose,
    projectCount: projects.length,
    bugRatio: totalTickets > 0 ? bugCount / totalTickets : 0,
    storyEpicRatio: totalTickets > 0 ? storyEpicCount / totalTickets : 0,
    urgentRatio: totalTickets > 0 ? urgentCount / totalTickets : 0,
    collaboratorCount: allCollaborators.length,
    timeBucket: timeStyle.bucket,
  });

  const badges = computeBadges({
    totalTickets,
    closedTickets,
    completionRate,
    medianDaysToClose,
    fastestClosed,
    longestOpen,
    mostCommented,
    projectCount: projects.length,
    collaboratorCount: allCollaborators.length,
    timeBucket: timeStyle.bucket,
    peakDayCount: peakDay?.count ?? 0,
  });

  const insights = buildInsights({
    totalTickets,
    closedTickets,
    openTickets,
    completionRate,
    medianDaysToClose,
    longestOpen,
    longestLifecycle,
    mostCommented,
    totalComments,
    peakMonth,
    busiestWeekday: busiestWeekday.day,
    projects,
    assignedCount,
    reportedCount,
  });

  return {
    user,
    siteName,
    siteUrl: baseSiteUrl,
    timeframeLabel: timeframe.label,
    isDemo,
    truncatedAtLimit,
    totalTickets,
    closedTickets,
    openTickets,
    completionRate,
    assignedCount,
    reportedCount,
    avgDaysToClose,
    medianDaysToClose,
    fastestClosed,
    longestOpen,
    longestLifecycle,
    totalComments,
    myCommentsCount,
    mostCommented,
    topCollaborators,
    monthlyActivity: monthlyBuckets,
    peakMonth,
    busiestWeekday: { day: busiestWeekday.day, count: busiestWeekday.count },
    weekdayDistribution,
    peakDay,
    timeStyle,
    projects,
    issueTypes,
    priorities,
    topLabels,
    persona,
    badges,
    insights,
    tickets: digests,
  };
}
