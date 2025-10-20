"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings, LogOut, Menu, X } from "lucide-react";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import { logout } from "@/lib/api/auth";

type ItemId = "home" | "features" | "dash";
type Item = { id: ItemId; label: string; href: string };

export default function Navbar() {
  const pathname = usePathname();
  const user = useAuthUser();
  const isHome = pathname === "/";

  const items: Item[] = useMemo(() => {
    const base: Item[] = [
      { id: "home", label: "Home", href: "/" },
      { id: "features", label: "Features", href: "/#features" },
    ];
    return user ? [...base, { id: "dash", label: "Dashboard", href: "/dashboard" }] : base;
  }, [user]);

  const right = user
    ? [
      { id: "settings", label: "Settings", href: "/account/details", icon: <Settings className="h-4 w-4" /> },
      { id: "logout", label: "Logout", href: "" },
    ]
    : [{ id: "login", label: "Login", href: "/login" }];

  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState<ItemId>("home");
  const [mobileOpen, setMobileOpen] = useState(false);

  const barRef = useRef<HTMLSpanElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  const moveRail = (id: ItemId) => {
    const host = centerRef.current;
    const rail = barRef.current;
    if (!host || !rail) return;
    const el = host.querySelector<HTMLAnchorElement>(`a[data-nav="${id}"]`);
    if (!el) return;
    rail.style.width = `${el.offsetWidth}px`;
    rail.style.left = `${el.offsetLeft}px`;
  };

  useEffect(() => {
    const hero = document.getElementById("hero");
    const onScroll = () => {
      if (!isHome || !hero) {
        setSolid(false);
        return;
      }
      const threshold = hero.offsetHeight - 80;
      setSolid(window.scrollY > threshold);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    const headerH = 84;
    let raf = 0;

    const compute = () => {
      if (pathname.startsWith("/dashboard")) {
        setActive("dash");
        return;
      }
      const mid = headerH + window.innerHeight / 2;
      const f = document.getElementById("features")?.getBoundingClientRect();
      const inFeatures = f && mid >= f.top && mid <= (f.top + (f.height ?? 0));
      setActive(inFeatures ? "features" : "home");
    };

    const onScrollOrResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(compute);
    };

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("hashchange", onScrollOrResize);
    compute();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("hashchange", onScrollOrResize);
    };
  }, [pathname]);

  useEffect(() => {
    const ro = new ResizeObserver(() => moveRail(active));
    if (centerRef.current) ro.observe(centerRef.current);
    moveRail(active);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onDocumentClick = (event: MouseEvent) => {
      const menuHost = mobileMenuRef.current;
      const toggle = mobileToggleRef.current;
      if (!menuHost || !toggle) return;
      const target = event.target as Node;
      if (!menuHost.contains(target) && !toggle.contains(target)) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [mobileOpen]);

  const onLogout = () => {
    logout();
    setMobileOpen(false);
  };

  const mobileMenuItems = user
    ? [
      { id: "home", label: "Home", href: "/" },
      { id: "dashboard", label: "Dashboard", href: "/dashboard" },
      { id: "settings", label: "Settings", href: "/account/details" },
      { id: "logout", label: "Logout", href: "" },
    ]
    : [];

  return (
    <header className={`nav-shell ${solid ? "nav-solid" : "nav-glass"} mx-auto w-[min(1200px,96%)] rounded-2xl`}>
      {/* fixed height row, 3 columns: left brand, center links, right actions */}
      <nav className="relative flex items-center justify-between h-16 px-3">
        {/* Left brand */}
        <Link href="/" className="flex items-center gap-3">
          <Image src="/assets/logo.svg" alt="Planning Pal" width={36} height={36} priority />
          <span className="font-semibold text-[18px] leading-none text-accent">Planning Pal</span>
        </Link>

        {/* Center links with rail */}
        <div ref={centerRef} className="relative hidden md:flex items-center gap-4 ml-6">
          {items.map(it => (
            <Link
              key={it.id}
              href={it.href}
              data-nav={it.id}
              className={`${solid ? "nav-pill-solid" : "nav-pill"} leading-none`}
              onClick={() => setActive(it.id)}
            >
              {it.label}
            </Link>
          ))}
          <span ref={barRef} className="nav-rail" aria-hidden />
        </div>

        {/* Right actions */}
        <div className="hidden md:flex items-center gap-2">
          {right.map(r =>
            r.id === "logout" ? (
              <button
                key="logout"
                type="button"
                onClick={onLogout}
                className={`${solid ? "nav-pill-solid bg-accent/10 hover:bg-white/20" : "nav-pill bg-white/10 hover:bg-white/20"} leading-none`}
              >
                <span className="inline-flex items-center gap-1">
                  <LogOut className="h-4 w-4" /> Logout
                </span>
              </button>
            ) : (
              <Link key={r.id} href={r.href} className={`${solid ? "nav-pill-solid" : "nav-pill"} leading-none`}>
                {"icon" in r ? <span className="inline-flex items-center gap-1"><Settings className="h-4 w-4" /> {r.label}</span> : r.label}
              </Link>
            )
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex md:hidden items-center gap-2">
          {user ? (
            <div className="relative">
              <button
                ref={mobileToggleRef}
                type="button"
                aria-expanded={mobileOpen}
                aria-controls="nav-mobile-menu"
                onClick={() => setMobileOpen(v => !v)}
                className={`${solid ? "nav-pill-solid" : "nav-pill"} inline-flex items-center gap-2`}
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                Menu
              </button>
              {mobileOpen && (
                <div
                  ref={mobileMenuRef}
                  id="nav-mobile-menu"
                  className="absolute right-0 z-50 mt-2 w-48 nav-menu p-2"
                >
                  {mobileMenuItems.map(item =>
                    item.id === "logout" ? (
                      <button
                        key={item.id}
                        type="button"
                        onClick={onLogout}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-white/30"
                      >
                        <span>Logout</span>
                        <LogOut className="h-4 w-4" />
                      </button>
                    ) : (
                      <Link
                        key={item.id}
                        href={item.href}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-white/30"
                        onClick={() => setMobileOpen(false)}
                      >
                        <span>{item.label}</span>
                      </Link>
                    )
                  )}
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className={`${solid ? "nav-pill-solid" : "nav-pill"} inline-flex items-center gap-2`}
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
