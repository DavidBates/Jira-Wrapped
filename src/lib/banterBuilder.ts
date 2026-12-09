import type { WrappedStats } from '../types/jira';

export interface BanterCard {
  kicker: string;
  lines: [string, string];
  ctaLabel: string;
}

function firstName(displayName: string): string {
  const first = displayName.trim().split(/\s+/)[0];
  return first || 'there';
}

export function buildBanterCards(stats: WrappedStats): BanterCard[] {
  const name = firstName(stats.user.displayName);
  const projectCount = stats.projects.length;
  const projectWord = projectCount === 1 ? 'project' : 'projects';

  // 0. Intro -> Year at a Glance (no persona spoiler)
  const introBanter: BanterCard =
    stats.totalTickets === 0
      ? {
          kicker: 'WAIT A MINUTE...',
          lines: [
            `Zero tickets matched for ${name} on ${stats.siteName}.`,
            `Either you achieved inbox enlightenment, or we're checking the wrong board.`,
          ],
          ctaLabel: 'See your year',
        }
      : stats.totalTickets >= 120
        ? {
            kicker: 'INCOMING DATA DUMP',
            lines: [
              `Whoa, ${name}. ${stats.totalTickets} tickets in ${stats.timeframeLabel}?`,
              `Your browser's Jira tab definitely earned overtime pay this year.`,
            ],
            ctaLabel: 'Unwrap my year',
          }
        : {
            kicker: `WELCOME BACK, ${name.toUpperCase()}`,
            lines: [
              `We just scanned ${stats.totalTickets} tickets across ${projectCount} ${projectWord}.`,
              `Ready to unpack the year you really had on ${stats.siteName}?`,
            ],
            ctaLabel: 'Unwrap my year',
          };

  // 1. Velocity -> Tickets Closed
  const velocityBanter: BanterCard =
    stats.completionRate >= 80
      ? {
          kicker: 'NEXT UP: THE CLOSURES',
          lines: [
            `Spoiler alert: your Done column worked overtime.`,
            `Let's see just how fast you cleared the board.`,
          ],
          ctaLabel: 'Show close rate',
        }
      : stats.openTickets > stats.closedTickets
        ? {
            kicker: 'NEXT UP: THE IN-FLIGHT BETS',
            lines: [
              `Not everything wraps up neatly inside a single sprint.`,
              `Some of us tackle the big, messy, long-arc problems...`,
            ],
            ctaLabel: 'Show velocity',
          }
        : {
            kicker: 'NEXT UP: CLOSURE VELOCITY',
            lines: [
              `Every ticket has a beginning, and plenty of yours met "Done".`,
              `Let's check your turnaround speed.`,
            ],
            ctaLabel: 'Show close rate',
          };

  // 2. Slow Burn -> Longest Open
  const slowBurn = stats.longestOpen || stats.longestLifecycle;
  const slowBurnBanter: BanterCard =
    stats.longestOpen && stats.longestOpen.ageDays >= 180
      ? {
          kicker: 'THE ELEPHANT ON THE BOARD',
          lines: [
            `Shhh... don't look now, but one open ticket has survived ${stats.longestOpen.ageDays} days.`,
            `Honestly, at this point it deserves a birthday cake.`,
          ],
          ctaLabel: 'Meet the survivor',
        }
      : stats.longestOpen
        ? {
            kicker: 'THE SLOW BURN',
            lines: [
              `Every backlog has that one stubborn ticket that survives sprint planning.`,
              `Here's the oldest open card still sitting on your board.`,
            ],
            ctaLabel: 'Reveal oldest ticket',
          }
        : slowBurn
          ? {
              kicker: 'BOARD CLEARED',
              lines: [
                `Wait, zero open tickets? You actually cleared the board.`,
                `Still, one ticket took the scenic route before closing...`,
              ],
              ctaLabel: 'See the marathon',
            }
          : {
              kicker: 'THE SLOW BURN',
              lines: [
                `Let's see which ticket lingered on your board the longest.`,
                `Queue the dramatic pause...`,
              ],
              ctaLabel: 'Check ticket age',
            };

  // 3. Discussion -> Most Commented
  const commentBanter: BanterCard =
    stats.mostCommented && stats.mostCommented.commentCount >= 20
      ? {
          kicker: 'MEANWHILE, IN THE COMMENTS...',
          lines: [
            `Some tickets are two-line fixes.`,
            `And then there was ${stats.mostCommented.key}, which turned into a full podcast episode.`,
          ],
          ctaLabel: "Let's double click on that",
        }
      : stats.mostCommented
        ? {
            kicker: 'ASYNC CONVERSATIONS',
            lines: [
              `${stats.totalComments} comments flew back and forth across your tickets.`,
              `Let's see which thread sparked the biggest debate, and who jumped in with you.`,
            ],
          ctaLabel: "Let's double click on that",
          }
        : {
            kicker: 'RADIO SILENCE',
            lines: [
              `Zero comment noise? Either you speak purely in PRs,`,
              `or nobody dared question your ticket descriptions.`,
            ],
            ctaLabel: 'Check collaborators',
          };

  // 4. Rhythm -> Peak Month
  const rhythmBanter: BanterCard = stats.peakMonth
    ? {
        kicker: 'CHECKING THE CALENDAR',
        lines: [
          `Looking back at your ${stats.timeframeLabel} timeline...`,
          `${stats.peakMonth.fullLabel} definitely hit different.`,
        ],
        ctaLabel: 'See monthly rhythm',
      }
    : {
        kicker: 'CHECKING THE CALENDAR',
        lines: [
          `Every builder has a weekly cadence.`,
          `Let's see which days of the week you shipped hardest.`,
        ],
        ctaLabel: 'See rhythm',
      };

  // 5. Footprint -> Projects & Mix
  const footprintBanter: BanterCard =
    projectCount >= 4
      ? {
          kicker: 'BORDER HOPPING',
          lines: [
            `Active across ${projectCount} different projects?`,
            `You basically had keys to every board on ${stats.siteName}.`,
          ],
          ctaLabel: 'See project mix',
        }
      : {
          kicker: 'YOUR JIRA DIET',
          lines: [
            `Bugs, Stories, Tasks, and urgent pings...`,
            `Here's what your ticket mix actually looked like.`,
          ],
          ctaLabel: 'Break it down',
        };

  // 6. Milestones -> Badges & Peak Day
  const milestoneBanter: BanterCard =
    stats.peakDay && stats.peakDay.count >= 5
      ? {
          kicker: 'TROPHY CASE',
          lines: [
            `Remember ${stats.peakDay.dateLabel}?`,
            `Something clicked, and ${stats.peakDay.count} tickets moved in a single day.`,
          ],
          ctaLabel: 'Unlock badges',
        }
      : {
          kicker: 'TROPHY CASE',
          lines: [
            `Before the big finale, let's check the records`,
            `and badges your year quietly unlocked.`,
          ],
          ctaLabel: 'Unlock badges',
        };

  // 7. Big Reveal -> Persona / Archetype
  const personaBanter: BanterCard =
    stats.totalTickets === 0
      ? {
          kicker: 'THE VERDICT IS IN',
          lines: [
            `Even with zero tickets on the board, every year has a title.`,
            `Here is your official Jira archetype...`,
          ],
          ctaLabel: 'Reveal my persona',
        }
      : {
          kicker: 'PUTTING IT ALL TOGETHER...',
          lines: [
            `We crunched your ${stats.closedTickets} closures, ${stats.totalComments} comments, and sprint rhythm.`,
            `Time to meet your ${stats.timeframeLabel} Jira alter ego...`,
          ],
          ctaLabel: 'Reveal my persona',
        };

  // 8. Finale -> Bento Summary
  const finaleBanter: BanterCard = {
    kicker: `THAT'S A WRAP, ${name.toUpperCase()}`,
    lines: [
      `One last look at your ${stats.timeframeLabel} highlight reel.`,
      `Grab the PNG card, copy the recap, or inspect every ticket.`,
    ],
    ctaLabel: 'Open finale card',
  };

  return [
    introBanter,
    velocityBanter,
    slowBurnBanter,
    commentBanter,
    rhythmBanter,
    footprintBanter,
    milestoneBanter,
    personaBanter,
    finaleBanter,
  ];
}
