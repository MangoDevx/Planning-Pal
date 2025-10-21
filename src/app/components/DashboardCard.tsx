export default function DashboardCard({
    title,
    className = "",
    cardClass = "",
    bodyClassName = "",
    children,
}: {
    title: string;
    className?: string;
    cardClass?: string;
    bodyClassName?: string;
    children: React.ReactNode;
}) {
    return (
        <section className={`h-full rounded-2xl overflow-hidden ${className}`}>
            <div className={`h-full rounded-2xl border p-4 overflow-hidden ${cardClass || "border-foreground/15 bg-white/95"}`}>
                <h3 className="text-sm font-semibold">{title}</h3>
                <div className={`mt-3 ${bodyClassName}`.trim()}>{children}</div>
            </div>
        </section>
    );
}
