import Navbar from "./components/Navbar";
import { FeatureCard } from "./components/FeatureCard";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-800 via-[#4B0082] to-[#2E003E]">
      {/* Page container */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Nav */}
        <Navbar />

        {/* Hero */}
        <section className="relative isolate overflow-hidden mt-8 flex flex-col md:flex-row md:items-center gap-8 rounded-3xl bg-white p-6 pb-24 shadow-2xl md:p-12">
          {/* Decorative wave (behind, hidden on xs) */}
          <svg
            className="pointer-events-none absolute -bottom-4 left-0 right-0 mx-auto hidden h-40 w-full -z-10 sm:block"
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              fill="url(#wave)"
              d="M0,192L60,165.3C120,139,240,85,360,74.7C480,64,600,96,720,133.3C840,171,960,213,1080,197.3C1200,181,1320,107,1380,69.3L1440,32V320H0Z"
            />
            <defs>
              <linearGradient id="wave" x1="0" x2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </svg>

          {/* Left content */}
          <div className="relative z-10 flex-1 pb-24 sm:pb-28">
            <p className="mb-3 inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
              Calendar • Interactive • Cooperative
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl md:text-5xl">
              Plan your time like a story.
            </h1>
            <p className="mt-4 max-w-xl text-slate-600">
              Planning Pal turns your schedule into a visual flow. Connect
              moments, explore paths, and see how your days fit together.
              Organize not just what happens, but how it unfolds.
            </p>
            <div id="cta" className="mt-5 flex flex-wrap gap-2.5">
              <a
                href="#features"
                className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:opacity-95"
              >
                Try the demo
              </a>
              <a
                href="#tech"
                className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View tech stack
              </a>
            </div>
          </div>

          {/* Illustration panel */}
          <div className="z-10 flex-1">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-indigo-50 to-white shadow">
              {/* Calendar mock */}
              <div
                className="absolute inset-4 rounded-xl bg-white p-3 shadow-inner"
                id="calendar-mock"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-700">
                    Week of May 12
                  </div>
                  <div className="flex gap-2">
                    <div className="h-6 w-6 rounded bg-slate-100" />
                    <div className="h-6 w-6 rounded bg-slate-100" />
                    <div className="h-6 w-6 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="grid h-40 grid-cols-7 gap-1 text-[10px] text-slate-500">
                  {Array.from({ length: 7 * 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="relative rounded border border-slate-100"
                    >
                      {i === 8 && (
                        <div className="absolute inset-1 rounded bg-indigo-100/80 p-1 text-[9px] font-medium text-indigo-700">
                          Design review
                        </div>
                      )}
                      {i === 18 && (
                        <div className="absolute inset-1 rounded bg-emerald-100/80 p-1 text-[9px] font-medium text-emerald-700">
                          Standup
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Graph mock */}
              <svg
                className="absolute bottom-2 right-2 h-28 w-40"
                viewBox="0 0 200 140"
                aria-hidden
              >
                <defs>
                  <marker
                    id="arrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                    markerUnits="strokeWidth"
                  >
                    <path d="M0,0 L0,6 L6,3 z" fill="#6366f1" />
                  </marker>
                </defs>
                <circle
                  cx="30"
                  cy="30"
                  r="14"
                  className="fill-white"
                  stroke="#c7d2fe"
                  strokeWidth="2"
                />
                <circle
                  cx="110"
                  cy="40"
                  r="14"
                  className="fill-white"
                  stroke="#86efac"
                  strokeWidth="2"
                />
                <circle
                  cx="60"
                  cy="100"
                  r="14"
                  className="fill-white"
                  stroke="#a5b4fc"
                  strokeWidth="2"
                />
                <circle
                  cx="160"
                  cy="95"
                  r="14"
                  className="fill-white"
                  stroke="#fca5a5"
                  strokeWidth="2"
                />
                <path
                  d="M44,30 C60,20 90,28 96,36"
                  stroke="#6366f1"
                  strokeWidth="2"
                  fill="none"
                  markerEnd="url(#arrow)"
                />
                <path
                  d="M44,30 C40,60 50,80 48,90"
                  stroke="#64748b"
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="3 4"
                  markerEnd="url(#arrow)"
                />
                <path
                  d="M74,100 C110,90 130,90 146,93"
                  stroke="#6366f1"
                  strokeWidth="2"
                  fill="none"
                  markerEnd="url(#arrow)"
                />
              </svg>
            </div>
          </div>
        </section>

        <section id="features" className="mt-24">
          <h2 className="text-center text-3xl font-bold text-white">
            Why PalPlanning
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-indigo-100">
            A task is more than a box on a day. Model dependencies, optional
            paths, and people in one system.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Calendar-first planning",
                desc: "Drag tasks onto a weekly or monthly grid. Color by label and attendees.",
              },
              {
                title: "Graph connections",
                desc: "Draw solid or dotted links to show required vs optional flows.",
              },
              {
                title: "Rich task fields",
                desc: "Name, description, date/time, attendees, color, location, label.",
              },
              {
                title: "Comment threads",
                desc: "Discuss every task and mention teammates.",
              },
              {
                title: "Offline-ready PWA",
                desc: "Works on Raspberry Pi with SQLite sync.",
              },
              {
                title: "Modern stack",
                desc: "React + Next.js UI, .NET Core API, SQLite storage.",
              },
            ].map((f) => (
              <FeatureCard key={f.title} title={f.title} desc={f.desc} />
            ))}
          </div>
        </section>

        {/* Calendar preview */}
        <section
          id="calendar"
          className="mt-16 rounded-3xl bg-white/90 p-6 shadow md:p-8\"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Calendar view</h2>
            <span className="text-xs text-slate-500">Google Calendar feel</span>
          </div>
          <div className="mt-6 grid grid-cols-7 gap-2 text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="text-center font-semibold text-slate-500">
                {d}
              </div>
            ))}
            {Array.from({ length: 35 }).map((_, i) => (
              <div
                key={i}
                className="relative h-28 rounded-xl border border-slate-200 bg-white p-1"
              >
                {i === 10 && (
                  <div className="absolute inset-x-1 top-1 rounded bg-indigo-100 px-2 py-1 text-[10px] font-medium text-indigo-700">
                    Workshop 10:00
                  </div>
                )}
                {i === 14 && (
                  <div className="absolute inset-x-1 top-9 rounded bg-rose-100 px-2 py-1 text-[10px] font-medium text-rose-700">
                    Client call 14:00
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Graph preview */}
        <section
          id="graph"
          className="mt-16 rounded-3xl bg-white/90 p-6 shadow md:p-8\"
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Task graph</h2>
            <span className="text-xs text-slate-500">
              Solid = required • Dotted = optional
            </span>
          </div>
          <div className="relative h-80 overflow-hidden rounded-2xl border border-slate-200">
            <svg viewBox="0 0 900 400" className="h-full w-full">
              <defs>
                <marker
                  id="arrow2"
                  markerWidth="10"
                  markerHeight="10"
                  refX="9"
                  refY="5"
                  orient="auto"
                  markerUnits="strokeWidth"
                >
                  <path d="M0,0 L0,10 L10,5 z" fill="#4f46e5" />
                </marker>
              </defs>
              {/* edges */}
              <path
                d="M160,120 C260,60 380,80 440,120"
                stroke="#4f46e5"
                strokeWidth="3"
                fill="none"
                markerEnd="url(#arrow2)"
              />
              <path
                d="M460,120 C520,160 600,170 700,130"
                stroke="#475569"
                strokeWidth="3"
                fill="none"
                strokeDasharray="6 6"
                markerEnd="url(#arrow2)"
              />
              <path
                d="M440,120 C430,210 360,260 300,300"
                stroke="#4f46e5"
                strokeWidth="3"
                fill="none"
                markerEnd="url(#arrow2)"
              />
              {/* nodes */}
              {[
                { x: 120, y: 120, label: "Draft brief", color: "#c7d2fe" },
                { x: 440, y: 120, label: "Design", color: "#a7f3d0" },
                {
                  x: 720,
                  y: 120,
                  label: "Optional prototype",
                  color: "#fde68a",
                },
                { x: 280, y: 300, label: "Handoff", color: "#fecaca" },
              ].map((n, i) => (
                <g key={i}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r="34"
                    fill="#fff"
                    stroke={n.color}
                    strokeWidth="3"
                  />
                  <text
                    x={n.x}
                    y={n.y + 55}
                    textAnchor="middle"
                    className="fill-slate-600 text-[12px]"
                  >
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            The production app lets you draw, delete, and label edges directly.
          </p>
        </section>

        {/* Footer */}
        <footer className="mt-5 text-center text-xs text-indigo-100">
          <p>© {new Date().getFullYear()} PalPlanning. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
