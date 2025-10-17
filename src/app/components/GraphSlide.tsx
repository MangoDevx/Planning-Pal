"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { MousePointer2, Square, Link2, Eraser, Orbit } from "lucide-react";

type Pt = { x: number; y: number };
const center = (el: HTMLElement): Pt => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

export default function GraphSlide() {
  const frameRef = useRef<HTMLDivElement>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLDivElement>(null);
  const bRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLDivElement>(null);
  const [pts, setPts] = useState<{ ab: [Pt, Pt]; ac: [Pt, Pt] } | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      if (!workRef.current || !aRef.current || !bRef.current || !cRef.current)
        return;
      const w = workRef.current.getBoundingClientRect();
      const toLocal = (p: Pt) => ({ x: p.x - w.left, y: p.y - w.top });
      setPts({
        ab: [toLocal(center(aRef.current)), toLocal(center(bRef.current))],
        ac: [toLocal(center(aRef.current)), toLocal(center(cRef.current))],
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
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(99,102,241,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {pts && (
              <>
                <path
                  d={`M ${pts.ab[0].x} ${pts.ab[0].y} L ${pts.ab[1].x} ${pts.ab[1].y}`}
                  stroke="#4f46e5"
                  strokeWidth="3"
                  fill="none"
                />
                <path
                  d={`M ${pts.ac[0].x} ${pts.ac[0].y} C ${pts.ac[0].x + 140} ${
                    pts.ac[0].y + 90
                  }, ${pts.ac[1].x - 140} ${pts.ac[1].y + 90}, ${pts.ac[1].x} ${
                    pts.ac[1].y
                  }`}
                  stroke="#f59e0b"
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
            Draft brief
          </div>

          <div
            ref={bRef}
            className="absolute right-[10%] top-[18%] -translate-y-1/2 rounded-[18px] bg-emerald-50/90 px-4 py-2 text-sm font-semibold text-emerald-900 shadow"
          >
            Design review
          </div>

          <div
            ref={cRef}
            className="absolute right-[12%] bottom-[12%] rounded-[18px] bg-rose-50/90 px-4 py-2 text-sm font-semibold text-rose-900 shadow"
          >
            Optional prototype
          </div>
        </div>
      </div>
    </div>
  );
}
