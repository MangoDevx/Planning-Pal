"use client";
import {
  Children,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface Props {
  autoPlayMs?: number;
  children: ReactNode | ReactNode[];
}

export default function Carousel({ autoPlayMs = 4000, children }: Props) {
  const slides = useMemo(() => Children.toArray(children) as ReactNode[], [children]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const next = () => {
    if (count === 0) return;
    setIndex((i) => (i + 1) % count);
  };
  const prev = () => {
    if (count === 0) return;
    setIndex((i) => (i - 1 + count) % count);
  };
  const goTo = (i: number) => {
    if (count === 0) return;
    setIndex(((i % count) + count) % count);
  };

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, autoPlayMs);
    return () => clearInterval(id);
  }, [autoPlayMs, count, paused]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b shadow"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((child, i) => (
          <div key={i} className="w-full shrink-0">
            {child}
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            aria-label="Previous"
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-surface/70 p-2 shadow hover:bg-white"
          >
            ‹
          </button>
          <button
            aria-label="Next"
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-surface/70 p-2 shadow hover:bg-white"
          >
            ›
          </button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => goTo(i)}
                className={`h-2.5 w-2.5 rounded-full ring-1 ring-slate-300 transition ${
                  i === index ? "bg-surface" : "bg-white/90 hover:bg-white"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
