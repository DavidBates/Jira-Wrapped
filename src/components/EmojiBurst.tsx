import { useEffect, useRef } from 'react';

export type ReactionKind = 'gasp' | 'cheer' | 'whoa' | 'wow' | 'why' | 'badge' | 'finale';

const REACTION_EMOJIS: Record<ReactionKind, string[]> = {
  gasp: ['😱', '😲', '🤯', '👀', '😳'],
  cheer: ['🎉', '🙌', '🔥', '🚀', '🥳', '✨'],
  whoa: ['😲', '🤯', '🚀', '⚡', '👀'],
  wow: ['✨', '🤩', '🙌', '🔥', '💎'],
  why: ['😅', '💀', '🤷', '🤔', '👀'],
  badge: ['🏆', '🎖️', '⭐', '✨'],
  finale: ['🎉', '🥳', '🚀', '✨', '🙌'],
};

interface EmojiBurstProps {
  triggerKey: string | number;
  kind: ReactionKind;
  count?: number;
}

export function EmojiBurst({ triggerKey, kind, count = 38 }: EmojiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const palette = REACTION_EMOJIS[kind];
    const pieces = Array.from({ length: count }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5),
      y: canvas.height * (0.35 + (Math.random() - 0.5) * 0.12),
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 11 - 3.5,
      size: 24 + Math.random() * 18,
      rot: (Math.random() - 0.5) * 0.6,
      vRot: (Math.random() - 0.5) * 0.08,
      emoji: palette[Math.floor(Math.random() * palette.length)],
      alpha: 1,
    }));

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let alive = false;

      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.3;
        p.vx *= 0.99;
        p.rot += p.vRot;
        if (frame > 42) {
          p.alpha = Math.max(0, p.alpha - 0.025);
        }
        if (p.alpha > 0 && p.y < canvas.height + 60) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.font = `${Math.round(p.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.fillText(p.emoji, 0, 0);
          ctx.restore();
        }
      }

      if (alive && frame < 140) {
        rafId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [triggerKey, kind, count]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
