"use client";

import { useEffect, useRef } from "react";

export default function Template({ children }: { children: React.ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.classList.remove("route-enter");
        // force reflow to restart animation
        void el.offsetWidth;
        el.classList.add("route-enter");
    });

    return (
        <div ref={ref} className="route-container">
            {children}
        </div>
    );
}
