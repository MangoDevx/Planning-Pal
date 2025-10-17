"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MousePointer2, Square, Link2, Eraser, Orbit } from "lucide-react";

type Pt = { x: number; y: number };
const center = (el: HTMLElement): Pt => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// timeline window
const START_H = 8; // 8 AM
const END_H = 18; // 6 PM
const totalMinutes = (END_H - START_H) * 60;

export default function GraphSlide() {
  const frameRef = useRef<HTMLDivElement>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLDivElement>(null);
  const bRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLDivElement>(null);

  const [pts, setPts] = useState<{ ab: [Pt, Pt]; ac: [Pt, Pt] } | null>(null);
  const [times, setTimes] = useState<{
    a: string;
    b: string;
    c: string;
  } | null>(null);

  useLayoutEffect(() => {
    const fmtTime = (minsFromStart: number) => {
      const abs = START_H * 60 + minsFromStart;
      const h24 = Math.max(0, Math.min(23 * 60 + 59, abs));
      const h = Math.floor(h24 / 60);
      const m = Math.round(h24 % 60);
      const ampm = h >= 12 ? "PM" : "AM";
      const h12 = ((h + 11) % 12) + 1;
      const mm = m.toString().padStart(2, "0");
      return `${h12}:${mm} ${ampm}`;
    };

    const update = () => {
      if (!workRef.current || !aRef.current || !bRef.current || !cRef.current)
        return;

      const w = workRef.current.getBoundingClientRect();
      const toLocal = (p: Pt) => ({ x: p.x - w.left, y: p.y - w.top });

      const aC = toLocal(center(aRef.current));
      const bC = toLocal(center(bRef.current));
      const cC = toLocal(center(cRef.current));

      // update line endpoints
      setPts({
        ab: [aC, bC],
        ac: [aC, cC],
      });

      // compute timeline times from x positions
      const xToTime = (x: number) => {
        const clamped = Math.max(0, Math.min(w.width, x));
        const p = clamped / w.width;
        const mins = p * totalMinutes;
        // round to nearest 5 minutes so the label looks tidy
        const rounded = Math.round(mins / 5) * 5;
        return fmtTime(rounded);
      };

      setTimes({
        a: xToTime(aC.x),
        b: xToTime(bC.x),
        c: xToTime(cC.x),
      });
    };

    update();
    const ro = new ResizeObserver(update);
    [
      frameRef.current,
      workRef.current,
      aRef.current,
      bRef.current,
      cRef.current,
    ].forEach((el) => el && ro.observe(el));
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, []);

  const gridBg =
    "linear-gradient(to right, rgba(99,102,241,0.08) 1px, transparent 1px), " +
    "linear-gradient(to bottom, rgba(99,102,241,0.08) 1px, transparent 1px)";

  const hours = Array.from(
    { length: END_H - START_H + 1 },
    (_, i) => START_H + i
  );

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-indigo-50 to-white shadow h-[260px] sm:h-[300px] md:h-[340px] lg:h-[360px]">
      <div
        ref={frameRef}
        className="absolute inset-3 md:inset-4 flex rounded-2xl border border-indigo-100/60 bg-white shadow-[inset_0_1px_0_rgba(99,102,241,0.06)]"
      >
        {/* Sidebar */}
        <aside className="w-14 shrink-0 border-r border-slate-100 bg-slate-50/70 p-2">
          <div className="flex h-full flex-col items-center gap-2">
            {[MousePointer2, Square, Link2, Orbit, Eraser].map((Icon, i) => (
              <button
                key={i}
                className="grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200 hover:text-indigo-600 hover:ring-indigo-200"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <div className="mt-auto text-[10px] text-slate-400">tools</div>
          </div>
        </aside>

        {/* Workspace with grid */}
        <div
          ref={workRef}
          className="relative min-w-0 flex-1"
          style={{ backgroundImage: gridBg, backgroundSize: "24px 24px" }}
        >
          {/* connection lines */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {pts && (
              <>
                {/* solid recommended */}
                <path
                  d={`M ${pts.ab[0].x} ${pts.ab[0].y} L ${pts.ab[1].x} ${pts.ab[1].y}`}
                  stroke="#4f46e5"
                  strokeWidth="3"
                  fill="none"
                />
                {/* dotted optional */}
                <path
                  d={`M ${pts.ac[0].x} ${pts.ac[0].y} C ${pts.ac[0].x + 140} ${
                    pts.ac[0].y + 90
                  }, ${pts.ac[1].x - 140} ${pts.ac[1].y + 90}, ${pts.ac[1].x} ${
                    pts.ac[1].y
                  }`}
                  stroke="#64748b"
                  strokeWidth="3"
                  strokeDasharray="7 9"
                  fill="none"
                />
              </>
            )}
          </svg>

          {/* Task boxes */}
          <div
            ref={aRef}
            className="absolute left-[8%] top-[48%] -translate-y-1/2 rounded-[20px] bg-sky-50/90 px-4 py-2 text-sm font-semibold text-sky-900 shadow"
          >
            {/* time chip */}
            {times && (
              <div className="mb-1 -mt-1 text-[11px] font-semibold text-slate-700">
                <span className="rounded bg-slate-100 px-2 py-0.5">
                  {times.a}
                </span>
              </div>
            )}
            Draft brief
          </div>

          <div
            ref={bRef}
            className="absolute right-[10%] top-[18%] -translate-y-1/2 rounded-[18px] bg-emerald-50/90 px-4 py-2 text-sm font-semibold text-emerald-900 shadow"
          >
            {times && (
              <div className="mb-1 -mt-1 text-[11px] font-semibold text-slate-700">
                <span className="rounded bg-slate-100 px-2 py-0.5">
                  {times.b}
                </span>
              </div>
            )}
            Design review
          </div>

          <div
            ref={cRef}
            className="absolute right-[12%] bottom-[12%] rounded-[18px] bg-rose-50/90 px-4 py-2 text-sm font-semibold text-rose-900 shadow"
          >
            {times && (
              <div className="mb-1 -mt-1 text-[11px] font-semibold text-slate-700">
                <span className="rounded bg-slate-100 px-2 py-0.5">
                  {times.c}
                </span>
              </div>
            )}
            Optional prototype
          </div>

          {/* Time axis */}
          <div className="absolute bottom-2 left-6 right-6">
            <div className="relative h-8">
              {/* base line */}
              <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-slate-200" />
              {/* ticks and labels */}
              <div
                className="grid h-full"
                style={{
                  gridTemplateColumns: `repeat(${hours.length - 1}, 1fr)`,
                }}
              >
                {hours.slice(0, -1).map((h) => {
                  const ampm = h >= 12 ? "PM" : "AM";
                  const disp = ((h + 11) % 12) + 1;
                  return (
                    <div key={h} className="relative">
                      <div className="absolute left-0 top-1/2 h-2 w-px -translate-y-1/2 bg-slate-300" />
                      <div className="absolute left-0 top-[18px] -translate-x-1/2 text-[11px] text-slate-500">
                        {disp} {ampm}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
