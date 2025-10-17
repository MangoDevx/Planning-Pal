import Image from "next/image";

export default function Navbar() {
  return (
    <header className="pt-6">
      <nav className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-lg backdrop-blur-lg">
        <div className="flex items-center gap-3">
          <Image src="/assets/logo.svg" alt="Icon" width={36} height={36} />
          <span className="text-xl font-semibold tracking-tight">
            Planning Pal
          </span>
        </div>
        <ul className="hidden items-center gap-8 text-sm font-medium text-slate-700 md:flex">
          <li>
            <a href="#features" className="hover:text-indigo-600">
              Features
            </a>
          </li>
          <li>
            <a href="#calendar" className="hover:text-indigo-600">
              Calendar
            </a>
          </li>
          <li>
            <a href="#graph" className="hover:text-indigo-600">
              Graph
            </a>
          </li>
          <li>
            <a href="#comments" className="hover:text-indigo-600">
              Comments
            </a>
          </li>
          <li>
            <a href="#faq" className="hover:text-indigo-600">
              FAQ
            </a>
          </li>
        </ul>
        <div className="flex items-center gap-3">
          <a
            href="#cta"
            className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-white/50 hover:bg-white"
          >
            Sign in
          </a>
          <a
            href="#cta"
            className="hidden rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow md:block"
          >
            Get Started
          </a>
        </div>
      </nav>
    </header>
  );
}
