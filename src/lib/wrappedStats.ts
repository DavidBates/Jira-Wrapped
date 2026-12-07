import type {
  CategoryStat,
  CollaboratorStat,
  JiraIssue,
  JiraUserSummary,
  MonthlyBucket,
  PersonaResult,
  TicketDigest,
  TimeframeOption,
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

function computePersona(params: {
  totalTickets: number;
  completionRate: number;
  avgCommentsPerTicket: number;
  medianDaysToClose: number | null;
  projectCount: number;
  bugRatio: number;
}): PersonaResult {
  const {
    totalTickets,
    completionRate,
    avgCommentsPerTicket,
    medianDaysToClose,
    projectCount,
    bugRatio,
  } = params;

  if (totalTickets === 0) {
    return {
      title: 'The Ghost of Jira Past',
      tagline: 'Inbox zero, board zero.',
      description: 'No tickets matched this window—either a very peaceful year or a different site awaits.',
      accentGradient: 'from-slate-500 to-zinc-600',
    };
  }

  if (bugRatio >= 0.42 && completionRate >= 60) {
    return {
      title: 'The Bug Exterminator',
      tagline: 'No edge case survives your watch.',
      description: `Nearly half your year was spent squashing defects and shipping clean fixes across the board.`,
      accentGradient: 'from-rose-500 via-orange-500 to-amber-400',
    };
  }

  if (avgCommentsPerTicket >= 4.5) {
    return {
      title: 'The Thread Architect',
      tagline: 'Where context lives and decisions happen.',
      description: `Your tickets sparked deep discussions, unblocking teammates with crystal-clear async specs.`,
      accentGradient: 'from-cyan-400 via-sky-500 to-indigo-500',
    };
  }

  if (completionRate >= 78 && medianDaysToClose !== null && medianDaysToClose <= 5) {
    return {
      title: 'The Velocity Closer',
      tagline: 'Picked up, shipped, moved to Done.',
      description: `With a ${completionRate}% close rate and a ${medianDaysToClose}-day median turnaround, tickets rarely lingered on your sprint.`,
      accentGradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    };
  }

  if (projectCount >= 4) {
    return {
      title: 'The Cross-Project Nomad',
      tagline: 'Every board knows your name.',
      description: `You jumped across ${projectCount} different Jira projects this year, bridging teams wherever needed.`,
      accentGradient: 'from-violet-500 via-fuchsia-500 to-pink-500',
    };
  }

  if (completionRate >= 65) {
    return {
      title: 'The Steady Shipper',
      tagline: 'Consistent momentum, week after week.',
      description: `You kept the backlog moving with a ${completionRate}% completion rate across ${totalTickets} tickets.`,
      accentGradient: 'from-amber-400 via-orange-500 to-pink-500',
    };
  }

  return {
    title: 'The Deep-Dive Builder',
    tagline: 'Tackling the meaty, multi-sprint problems.',
    description: `You leaned into complex, long-horizon work that took serious focus across ${totalTickets} tickets.`,
    accentGradient: 'from-indigo-500 via-purple-500 to-fuchsia-500',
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

  const recordCollaborator = (person: { accountId?: string; displayName?: string; avatarUrls?: Record<string, string> } | null | undefined) => {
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

    // Monthly & weekday activity
    if (createdDate >= windowStart && createdDate <= windowEnd) {
      const mBucket = monthMap.get(monthKey(createdDate));
      if (mBucket) mBucket.created += 1;
    }

    if (resolvedDate && resolvedDate >= windowStart && resolvedDate <= windowEnd) {
      const mBucket = monthMap.get(monthKey(resolvedDate));
      if (mBucket) mBucket.closed += 1;
    }

    const activityDate = resolvedDate && resolvedDate >= windowStart && resolvedDate <= windowEnd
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
    closeDurations.length > 0
      ? closeDurations[Math.floor(closeDurations.length / 2)]
      : null;

  const fastestClosed =
    closedTicketsList
      .filter((t) => t.daysToClose !== null)
      .sort((a, b) => (a.daysToClose ?? 0) - (b.daysToClose ?? 0))[0] ?? null;

  const longestOpen =
    openTicketsList.sort((a, b) => b.ageDays - a.ageDays)[0] ?? null;

  const longestLifecycle =
    [...digests].sort((a, b) => b.ageDays - a.ageDays)[0] ?? null;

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

  let timeStyle = {
    label: 'Peak-Hours Operator',
    detail: 'Most of your ticket updates landed smoothly during core working hours.',
  };
  if (hourBuckets.morning > hourBuckets.workday && hourBuckets.morning >= hourBuckets.evening) {
    timeStyle = {
      label: 'Morning Momentum',
      detail: 'You knocked out your biggest wave of Jira activity before 11:00 AM.',
    };
  } else if (hourBuckets.evening > hourBuckets.workday && hourBuckets.evening > hourBuckets.morning) {
    timeStyle = {
      label: 'After-Hours Closer',
      detail: 'A huge chunk of your tickets wrapped up late afternoon or in the evening.',
    };
  }

  const projects = toCategoryStats(projectMap, totalTickets);
  const issueTypes = toCategoryStats(issueTypeMap, totalTickets);
  const priorities = toCategoryStats(priorityMap, totalTickets);
  const topLabels = toCategoryStats(labelMap, totalTickets).slice(0, 6);

  const topCollaborators = Array.from(collaboratorMap.values())
    .sort((a, b) => b.interactions - a.interactions)
    .slice(0, 5);

  const bugCount =
    issueTypes.find((t) => t.name.toLowerCase().includes('bug'))?.count ?? 0;

  const persona = computePersona({
    totalTickets,
    completionRate,
    avgCommentsPerTicket: totalTickets > 0 ? totalComments / totalTickets : 0,
    medianDaysToClose,
    projectCount: projects.length,
    bugRatio: totalTickets > 0 ? bugCount / totalTickets : 0,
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
    tickets: digests,
  };
}
