import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { audioEngine } from '../lib/audioEngine';
import type { BanterCard } from '../lib/banterBuilder';

interface TypewriterBanterProps {
  card: BanterCard;
  autoPlay: boolean;
  musicOn: boolean;
  onTypingComplete: () => void;
  onContinue: () => void;
}

export function TypewriterBanter({
  card,
  autoPlay,
  musicOn,
  onTypingComplete,
  onContinue,
}: TypewriterBanterProps) {
  const fullFirst = card.lines[0];
  const fullSecond = card.lines[1];
  const totalChars = fullFirst.length + fullSecond.length;

  const [charCount, setCharCount] = useState(0);
  const [done, setDone] = useState(false);

  const onCompleteRef = useRef(onTypingComplete);
  onCompleteRef.current = onTypingComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setCharCount(totalChars);
      setDone(true);
      onCompleteRef.current();
      return;
    }

    setCharCount(0);
    setDone(false);

    let current = 0;
    let pauseTicks = 0;
    const interval = window.setInterval(() => {
      if (current === fullFirst.length && pauseTicks < 8) {
        pauseTicks += 1;
        return;
      }
      current += 1;
      setCharCount(current);
      if (current >= totalChars) {
        window.clearInterval(interval);
        setDone(true);
        onCompleteRef.current();
      }
    }, 22);

    return () => window.clearInterval(interval);
  }, [card, fullFirst.length, totalChars]);

  useEffect(() => {
    if (!done && musicOn) {
      audioEngine.startTypingLoop();
      return () => {
        audioEngine.stopTypingLoop();
      };
    }
    audioEngine.stopTypingLoop();
    return undefined;
  }, [card, done, musicOn]);

  const typedFirst = fullFirst.slice(0, Math.min(charCount, fullFirst.length));
  const typedSecond =
    charCount > fullFirst.length ? fullSecond.slice(0, charCount - fullFirst.length) : '';
  const typingFirstLine = charCount <= fullFirst.length && !done;
  const typingSecondLine = charCount > fullFirst.length && !done;

  const handleSurfaceClick = () => {
    if (!done) {
      setCharCount(totalChars);
      setDone(true);
      onCompleteRef.current();
      return;
    }
    onContinue();
  };

  return (
    <div className="flex min-h-[20rem] flex-col justify-between gap-8 py-4">
      <div onClick={handleSurfaceClick} className="cursor-pointer select-none">
        <p className="anim-reveal text-xs font-bold tracking-[0.2em] text-sky-300 uppercase">
          {card.kicker}
        </p>

        <div className="mt-6 space-y-4">
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            {typedFirst}
            {typingFirstLine && <span className="typing-cursor" aria-hidden="true" />}
          </h1>

          {(typedSecond.length > 0 || typingSecondLine || done) && (
            <p className="text-xl font-semibold text-slate-300 sm:text-3xl sm:leading-snug">
              {typedSecond}
              {typingSecondLine && <span className="typing-cursor" aria-hidden="true" />}
              {done && <span className="typing-cursor opacity-60" aria-hidden="true" />}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 pt-2">
        <span className="text-xs text-slate-400">
          {done
            ? autoPlay
              ? 'Revealing stat...'
              : 'Click Next to reveal'
            : 'Click text to finish typing'}
        </span>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
        >
          {card.ctaLabel}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
