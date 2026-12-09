import { useEffect, useRef, useState } from 'react';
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
    <div className="banter-content flex flex-col justify-between gap-8 py-4">
      <div onClick={handleSurfaceClick} className="cursor-pointer select-none">
        <p className="anim-reveal text-xs font-bold tracking-[0.2em] text-sky-300 uppercase">
          {card.kicker}
        </p>

        <div className="mt-6 space-y-4">
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            <span className="banter-reserved" aria-hidden="true">{fullFirst}</span>
            <span className="banter-typed">{typedFirst}
            {typingFirstLine && <span className="typing-cursor" aria-hidden="true" />}</span>
          </h1>

          {(
            <p className="text-xl font-semibold text-slate-300 sm:text-3xl sm:leading-snug">
              <span className="banter-reserved" aria-hidden="true">{fullSecond}</span>
              <span className="banter-typed">{typedSecond}
              {typingSecondLine && <span className="typing-cursor" aria-hidden="true" />}
              {done && <span className="typing-cursor opacity-60" aria-hidden="true" />}</span>
            </p>
          )}
        </div>
      </div>

      <p className="min-h-4 text-xs text-slate-400" aria-live="polite">
        {done ? (autoPlay ? 'Revealing stat...' : '') : 'Click text to finish typing'}
      </p>
    </div>
  );
}
