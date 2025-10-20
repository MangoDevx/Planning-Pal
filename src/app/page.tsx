import Navbar from "./components/Navbar";
import Carousel from "./components/Carousel";
import CalendarSlide from "./components/CalendarSlide";
import GraphSlide from "./components/GraphSlide";
import { Rocket, HatGlasses, Code, ChevronDown } from "lucide-react";
import Image from "next/image";

export default function LandingPage() {
  return (
    <main>
      <Navbar />

      {/* HERO */}
      <section id="hero" className="relative min-h-[calc(100svh-10svh)] flex items-center">
        <div className="site-container-wide grid grid-cols-1 lg:grid-cols-12 gap-10 w-full">
          {/* left copy */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="mb-3 inline-flex w-fit items-center rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent ring-1 ring-accent/50 backdrop-blur-sm">
              Essential • Interactive • Cooperative
            </p>

            <h1 className="text-[clamp(2rem,6vw,4rem)] leading-[1.05] font-extrabold tracking-tight text-subheader">
              Plan the perfect story.
            </h1>
            <p className="mt-4 max-w-xl text-accent/85">
              Planning Pal turns your schedule into a visual flow. Connect
              moments, explore paths, and see how your days fit together.
              Organize not just what happens, but how it unfolds.
            </p>

            <div className="mt-6 flex gap-3">
              <a href="#features" className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-black hover:opacity-95">
                Get started
              </a>
              <a href="#features" className="rounded-full border border-accent/40 bg-white/5 px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-accent/10">
                Explore Features
              </a>
            </div>
          </div>

          {/* right visual */}
          <div className="lg:col-span-6 flex min-h-[420px]">
            <div className="w-full rounded-3xl border border-foreground/10 bg-white/6 p-4 shadow">
              <Carousel autoPlayMs={4000}>
                <CalendarSlide />
                <GraphSlide />
              </Carousel>
            </div>
          </div>
        </div>

        {/* Larger animated down control */}
        <a
          href="#features"
          aria-label="Scroll to features"
          className="hero-down absolute bottom-8 left-1/2 -translate-x-1/2 grid h-14 w-14 place-items-center rounded-full border border-foreground/25 bg-white/10 backdrop-blur hover:bg-white/16"
        >
          <ChevronDown className="h-7 w-7 text-foreground/85" />
        </a>
      </section>

      {/* ----- DARK THEME SECTIONS ----- */}
      <div className="bg-[oklch(0.1913_0_0)] text-[oklch(0.92_0_0)]">
        {/* FEATURES — lively animated cards */}
        <section id="features" className="min-h-svh flex items-center py-20">
          <div className="site-container-wide w-full">
            <h2 className="text-center text-3xl font-bold">Why Planning Pal</h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-accent">
              A task is more than a box on a calendar, for many it is a lifeline.
              Plan, visualize, collaborate, and discuss all in one place.
            </p>

            {/* Top: two big feature tiles */}
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <div className="card-float rounded-2xl border border-white/10 bg-white/5 p-6">
                <h3 className="text-xl font-semibold text-accent">Collaborative calendar</h3>
                <p className="mt-2 text-white/80">
                  Share a live calendar. Invite teammates, react, comment, and plan together.
                  Presence indicators and history keep everyone aligned.
                </p>
                <div className="mt-6 relative w-full aspect-[3/2] overflow-hidden rounded-xl border border-white/10 bg-white/5">
                  <Image
                    src="/assets/CollaborativeCalendarDemo.png"
                    alt="collab demo image"
                    fill
                    sizes="(min-width: 1024px) 40vw, 90vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="card-float rounded-2xl border border-white/10 bg-white/5 p-6">
                <h3 className="text-xl font-semibold text-accent">Visual workflow builder</h3>
                <p className="mt-2 text-white/80">
                  Drag nodes, connect paths, and define optional branches. Build flows that
                  show how moments unfold across time.
                </p>
                <div className="mt-6 h-56 rounded-xl border border-white/10 bg-white/5 grid place-items-center text-white/60">
                  visual builder preview (TBD)
                </div>
              </div>
            </div>

            {/* Bottom: three animated info cards */}
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <InfoCard
                title="Modern"
                desc="Built with a modern stack for speed and reliability."
                icon={<Rocket className="h-7 w-7 text-accent" />}
                accent="from-[oklch(0.7_0.09_150)] to-[oklch(0.76_0.12_150)]"
              />
              <InfoCard
                title="Privacy"
                desc="Your data is yours. No tracking or ads. Self-hostable (WIP)."
                icon={<HatGlasses className="h-7 w-7 text-accent" />}
                accent="from-[oklch(0.72_0.06_140)] to-[oklch(0.78_0.07_140)]"
              />
              <InfoCard
                title="Open Source"
                desc="Open source. Read the code, contribute, make it yours (WIP)."
                icon={<Code className="h-7 w-7 text-accent" />}
                accent="from-[oklch(0.75_0.1_160)] to-[oklch(0.82_0.12_160)]"
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/* Small animated info card */
function InfoCard({
  title,
  desc,
  icon,
  accent,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="card-float group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-5">
      <div className={`absolute -inset-1 opacity-0 group-hover:opacity-20 blur-2xl transition-opacity bg-gradient-to-tr ${accent}`} />
      <div className="relative flex items-start gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 border border-white/15">{icon}</div>
        <div>
          <h4 className="font-semibold text-accent">{title}</h4>
          <p className="mt-1 text-sm text-white/75">{desc}</p>
        </div>
      </div>
    </div>
  );
}
