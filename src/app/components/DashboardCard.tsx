"use client";
import React from "react";

type Props = {
    title?: React.ReactNode;
    actions?: React.ReactNode;
    footer?: React.ReactNode;
    className?: string;
    children?: React.ReactNode;
    dense?: boolean;
};

export default function DashboardCard({
    title,
    actions,
    footer,
    className = "",
    children,
    dense,
}: Props) {
    const base =
        "flex h-full flex-col overflow-hidden rounded-2xl border border-foreground/15 bg-white shadow";
    const headerBase =
        "flex items-center justify-between border-b border-foreground/10";
    const footerBase = "border-t border-foreground/10";

    return (
        <section className={`${base} ${className}`}>
            {(title || actions) && (
                <header
                    className={`${headerBase} ${dense ? "px-3 py-2" : "px-4 py-3"}`}
                >
                    <h3 className="text-sm font-semibold text-header">{title}</h3>
                    {actions}
                </header>
            )}

            <div className={`${dense ? "p-3" : "p-4"} flex-1`}>{children}</div>

            {footer && (
                <footer
                    className={`${footerBase} ${dense ? "px-3 py-2" : "px-4 py-3"}`}
                >
                    {footer}
                </footer>
            )}
        </section>
    );
}
