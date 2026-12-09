import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Fit a complete story into the space left between the persistent controls. */
export function ViewportCard({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current!;
    const content = contentRef.current!;
    const fit = () => {
      // Measure layout, not transformed rectangles, so scaling cannot feed back.
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      const scale = Math.min(1, width / Math.max(1, content.scrollWidth), height / Math.max(1, content.offsetHeight));
      content.style.transform = `scale(${scale})`;
      content.style.left = `${(width - content.offsetWidth * scale) / 2}px`;
      content.style.top = `${Math.max(0, (height - content.offsetHeight * scale) / 2)}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    observer.observe(content);
    fit();
    return () => observer.disconnect();
  }, []);

  return <div className="viewport-card-frame" ref={frameRef}>
    <div className="viewport-card-content" ref={contentRef}>{children}</div>
  </div>;
}
