import { ARCHETYPE_PORTRAITS } from './archetypePortraits';
import type { WrappedStats } from '../types/jira';

export function buildSummaryText(stats: WrappedStats): string {
  const lines = [
    `Jira Wrapped (${stats.timeframeLabel}) / ${stats.user.displayName} @ ${stats.siteName}`,
    `Persona: ${stats.persona.title} / "${stats.persona.tagline}"`,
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

/** Use the same high-fidelity portrait as the finale. */
export async function createSummaryCardCanvas(stats: WrappedStats): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1840;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image export is not supported in this browser.');
  const ink = '#272130', acid = '#e9f866', cream = '#fff3df', purple = '#5720ca';
  ctx.fillStyle = acid;
  ctx.fillRect(0, 0, 1200, 1840);

  const text = (value: string, x: number, y: number, size: number, maxWidth: number, color = ink, weight = 800) => {
    ctx.fillStyle = color;
    let fitted = size;
    do { ctx.font = `${weight} ${fitted}px system-ui, sans-serif`; fitted -= 1; }
    while (ctx.measureText(value).width > maxWidth && fitted > 14);
    ctx.fillText(value, x, y, maxWidth);
  };
  const panel = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.roundRect(x + 7, y + 8, w, h, 20); ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
  };

  text('JIRA / WRAPPED', 140, 75, 26, 440);
  text(stats.timeframeLabel.toUpperCase(), 650, 75, 22, 490);
  text(stats.user.displayName, 60, 195, 76, 650);
  text('Your year in Jira.', 60, 272, 55, 650);
  text(`${stats.persona.archetype} archetype`, 60, 350, 36, 640);
  text(stats.siteName, 60, 399, 22, 640, ink, 500);

  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Could not load your archetype portrait. Please try again.'));
    image.src = ARCHETYPE_PORTRAITS[stats.persona.archetype];
  });
  // Contain the original portrait without stretching or cutting off props.
  const portraitScale = Math.min(420 / image.naturalWidth, 355 / image.naturalHeight);
  const portraitWidth = image.naturalWidth * portraitScale;
  const portraitHeight = image.naturalHeight * portraitScale;
  ctx.drawImage(image, 720 + (420 - portraitWidth) / 2, 100 + (355 - portraitHeight) / 2, portraitWidth, portraitHeight);

  panel(60, 465, 1080, 185, purple);
  text(`${stats.persona.archetype.toUpperCase()} / YOUR JIRA PERSONA`, 90, 508, 20, 1000, cream);
  text(stats.persona.title, 90, 571, 51, 1000, acid);
  text(stats.persona.tagline, 90, 614, 25, 1000, cream, 500);

  const longest = stats.longestOpen || stats.longestLifecycle;
  const metrics = [
    ['TICKETS TOUCHED', stats.totalTickets.toLocaleString(), `${stats.projects.length} projects. Plenty of plot.`, cream],
    ['YOU SHIPPED', stats.closedTickets.toLocaleString(), `${stats.completionRate}% reached Done.`, '#b7a2ef'],
    [stats.longestOpen ? 'THE SURVIVOR' : 'THE LONG GAME', longest ? `${longest.ageDays}d` : 'N/A', longest?.key || 'No ticket history yet.', '#ff9279'],
    ['THE CONVERSATION', String(stats.mostCommented?.commentCount ?? stats.totalComments), stats.mostCommented?.key || 'Total comments', cream],
  ];
  metrics.forEach(([label, value, sub, fill], index) => {
    const x = 60 + index % 2 * 555, y = 682 + Math.floor(index / 2) * 232;
    panel(x, y, 525, 207, fill);
    text(label, x + 26, y + 40, 19, 470);
    text(value, x + 26, y + 132, 87, 470);
    text(sub, x + 26, y + 176, 23, 470, ink, 600);
  });
  panel(60, 1160, 1080, 307, cream);
  text('THE HIGHLIGHT REEL', 88, 1203, 22, 1000);
  const highlights = [
    ['Median close time', stats.medianDaysToClose === null ? 'N/A' : `${stats.medianDaysToClose} days`],
    ['Peak month', stats.peakMonth?.fullLabel || 'N/A'],
    ['Power day', stats.busiestWeekday.day],
    ['Home board', stats.projects[0]?.name || 'N/A'],
    ['Top collaborator', stats.topCollaborators[0]?.displayName || 'Solo builder'],
  ];
  highlights.forEach(([label, value], index) => {
    const y = 1250 + index * 43;
    text(label, 88, y, 22, 320, ink, 500);
    text(value, 438, y, 25, 670);
  });
  text(stats.truncatedAtLimit ? 'Based on your most recent 25,000 updated tickets.' : 'A little chaos. A lot of ticket history.', 60, 1527, 22, 1080);
  const loadFooterImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const asset = new Image();
    asset.onload = () => resolve(asset);
    asset.onerror = () => reject(new Error('Could not load the maker branding. Please try again.'));
    asset.src = src;
  });
  const [logo, qr, appLogo] = await Promise.all([
    loadFooterImage('/mm_logo.png'),
    loadFooterImage('/maker-qr.png'),
    loadFooterImage('/jw_logo.png'),
  ]);
  ctx.drawImage(appLogo, 60, 31, 64, 64);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 1590); ctx.lineTo(1140, 1590); ctx.stroke();

  // Crop only the source asset's transparent padding so the artwork fills the footer.
  const logoWidth = 200 * 754 / 942;
  ctx.drawImage(logo, 203, 302, 754, 942, 60, 1615, logoWidth, 200);
  ctx.textAlign = 'center';
  text('Made by a modern magician', 600, 1725, 34, 620);
  ctx.textAlign = 'left';

  // Preserve the supplied alpha channel; the yellow report provides the quiet zone.
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, 944, 1634, 172, 172);
  ctx.imageSmoothingEnabled = true;
  return canvas;
}

export async function downloadSummaryCardPng(stats: WrappedStats): Promise<void> {
  const canvas = await createSummaryCardCanvas(stats);
  const link = document.createElement('a');
  link.download = `jira-wrapped-${stats.siteName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
