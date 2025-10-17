import Navbar from "./components/Navbar";
import { FeatureCard } from "./components/FeatureCard";
import Carousel from "./components/Carousel";
import CalendarSlide from "./components/CalendarSlide";
import { Calendar, Boxes, Users, Rocket, HatGlasses, Code } from "lucide-react";
import GraphSlide from "./components/GraphSlide";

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
              Plan the perfect story.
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
                Explore Features
              </a>
            </div>
          </div>

          {/* Illustration panel */}
          <div className="z-10 flex-1">
            <Carousel autoPlayMs={45000000}>
              <CalendarSlide />
              <GraphSlide />
            </Carousel>
          </div>
        </section>

        <section id="features" className="mt-14">
          <h2 className="text-center text-3xl font-bold text-white">
            Why Planning Pal
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-indigo-100">
            A task is more than a box on a calendar, for many it is a lifeline.
            Plan, visualize, collaborate, and discuss all in one place.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Essential Calendar",
                desc: "Everything you would want from a calendar and no more. No junk or bloat, just what you need.",
                icon: <Calendar className="h-8 w-8 text-indigo-600" />,
              },
              {
                title: "Visual Connections",
                desc: "Instead of just listing tasks, you can draw how one moment leads to another like sketching your day. It’s a visual way to organize time, explore possibilities, and understand the flow of your work or life.",
                icon: <Boxes className="h-8 w-8 text-indigo-600" />,
              },
              {
                title: "Collaboration",
                desc: "Create a session to share your plan with teammates in real-time! Comment, chat, and plan with everyone involved.",
                icon: <Users className="h-8 w-8 text-indigo-600" />,
              },
              {
                title: "Modern",
                desc: "Made with some of the latest technology to ensure a smooth and responsive experience.",
                icon: <Rocket className="h-8 w-8 text-indigo-600" />,
              },
              {
                title: "Private",
                desc: "Your data is yours. No tracking, no ads, no selling your data. You can even host your own Pal Planner (WIP).",
                icon: <HatGlasses className="h-8 w-8 text-indigo-600" />,
              },
              {
                title: "Open Source",
                desc: "Completely open source! Check out the code on GitHub and contribute if you like. (WIP)",
                icon: <Code className="h-8 w-8 text-indigo-600" />,
              },
            ].map((f) => (
              <FeatureCard
                key={f.title}
                title={f.title}
                desc={f.desc}
                icon={f.icon}
              />
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-5 text-center text-xs text-indigo-100">
          <p>© {new Date().getFullYear()} PalPlanning. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
