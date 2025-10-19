export default function DashboardCard({
    title,
    className = "",
    cardClass = "",
    children,
}: {
    title: string;
    className?: string;
    cardClass?: string;
    children: React.ReactNode;
}) {
    return (
        <section className={`h-full ${className}`}>
            <div className={`h-full rounded-2xl border p-4 ${cardClass || "border-foreground/15 bg-white/95"}`}>
                <h3 className="text-sm font-semibold">{title}</h3>
                <div className="mt-3 h-[calc(100%-1.25rem)] flex-1">{children}</div>
            </div>
        </section>
    );
}