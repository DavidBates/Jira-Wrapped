import type { WrappedStats } from '../types/jira';

export function buildSummaryText(stats: WrappedStats): string {
  const lines = [
    `Jira Wrapped (${stats.timeframeLabel}) — ${stats.user.displayName} @ ${stats.siteName}`,
    `Persona: ${stats.persona.title} — "${stats.persona.tagline}"`,
    ``,
    `• Tickets involved: ${stats.totalTickets}`,
    `• Tickets closed: ${stats.closedTickets} (${stats.completionRate}% close rate)`,
    stats.medianDaysToClose !== null
      ? `• Median time to close: ${stats.medianDaysToClose} days`
      : null,
    stats.longestOpen
      ? `• Longest ticket open: ${stats.longestOpen.key} (${stats.longestOpen.ageDays} days)`
      : null,
    stats.mostCommented
      ? `• Most commented ticket: ${stats.mostCommented.key} (${stats.mostCommented.commentCount} comments)`
      : null,
    stats.peakMonth ? `• Peak month: ${stats.peakMonth.fullLabel}` : null,
    stats.projects[0] ? `• Top project: ${stats.projects[0].name} (${stats.projects[0].count} tickets)` : null,
  ].filter(Boolean);

  return lines.join('\n');
}

export function downloadSummaryCardPng(stats: WrappedStats): void {
  const width = 1200;
  const height = 1480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090d1f');
  bg.addColorStop(0.5, '#130d2e');
  bg.addColorStop(1, '#081726');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative glow blobs
  const glow1 = ctx.createRadialGradient(200, 200, 20, 200, 200, 480);
  glow1.addColorStop(0, 'rgba(217, 70, 239, 0.28)');
  glow1.addColorStop(1, 'rgba(217, 70, 239, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(980, 1180, 20, 980, 1180, 520);
  glow2.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
  glow2.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  const drawRoundedCard = (x: number, y: number, w: number, h: number, r = 28) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();
  };

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(`JIRA WRAPPED • ${stats.timeframeLabel.toUpperCase()}`, 72, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 60px system-ui, -apple-system, sans-serif';
  ctx.fillText(stats.user.displayName, 72, 166);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(stats.siteName, 72, 210);

  // Persona Banner
  drawRoundedCard(72, 255, 1056, 175, 30);
  ctx.fillStyle = '#f472b6';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('YOUR JIRA PERSONA', 108, 308);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.fillText(stats.persona.title, 108, 362);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(stats.persona.tagline, 108, 404);

  // 4 Hero Metrics
  const cards = [
    {
      label: 'TICKETS INVOLVED',
      value: `${stats.totalTickets.toLocaleString()}${stats.truncatedAtLimit ? '+' : ''}`,
      sub: `Across ${stats.projects.length} projects`,
      color: '#38bdf8',
    },
    { label: 'TICKETS CLOSED', value: String(stats.closedTickets), sub: `${stats.completionRate}% close rate`, color: '#34d399' },
    {
      label: 'LONGEST OPEN',
      value: stats.longestOpen ? `${stats.longestOpen.ageDays}d` : stats.longestLifecycle ? `${stats.longestLifecycle.ageDays}d` : '—',
      sub: stats.longestOpen?.key || stats.longestLifecycle?.key || 'None open',
      color: '#fb923c',
    },
    {
      label: 'MOST COMMENTED',
      value: stats.mostCommented ? `${stats.mostCommented.commentCount}` : String(stats.totalComments),
      sub: stats.mostCommented ? `${stats.mostCommented.key} comments` : 'Total comments',
      color: '#e879f9',
    },
  ];

  cards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 72 + col * 542;
    const y = 468 + row * 260;
    drawRoundedCard(x, y, 514, 232, 28);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(card.label, x + 34, y + 54);

    ctx.fillStyle = card.color;
    ctx.font =
      card.value.length >= 6
        ? '800 68px system-ui, -apple-system, sans-serif'
        : '800 84px system-ui, -apple-system, sans-serif';
    ctx.fillText(card.value, x + 34, y + 150);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(card.sub, x + 34, y + 196);
  });

  // Highlights Card
  drawRoundedCard(72, 995, 1056, 360, 28);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('YEAR HIGHLIGHTS', 108, 1052);

  const highlights = [
    `Median close speed: ${stats.medianDaysToClose !== null ? `${stats.medianDaysToClose} days` : 'N/A'}`,
    `Peak month: ${stats.peakMonth ? `${stats.peakMonth.fullLabel} (${stats.peakMonth.touched} updates)` : 'N/A'}`,
    `Busiest day of week: ${stats.busiestWeekday.day}`,
    `Top project: ${stats.projects[0] ? `${stats.projects[0].name} (${stats.projects[0].count} tickets)` : 'N/A'}`,
    `Top collaborator: ${stats.topCollaborators[0] ? stats.topCollaborators[0].displayName : 'Solo builder'}`,
  ];

  highlights.forEach((line, idx) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`•  ${line}`, 108, 1112 + idx * 50);
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Generated ephemerally in memory • Zero Jira data stored', 72, 1420);

  const link = document.createElement('a');
  link.download = `jira-wrapped-${stats.siteName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
