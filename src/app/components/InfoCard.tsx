export default function InfoCard({
    rows,
    className = "",
}: {
    rows: { label: string; value: string | number }[];
    className?: string;
}) {
    return (
        <div className={`glass glass-border border rounded-2xl p-4 shadow text-white h-full ${className}`}>
            <dl className="grid gap-3 text-sm h-full">
                {rows.map((r) => (
                    <div key={r.label} className="flex items-center justify-between">
                        <dt className="text-white/70">{r.label}</dt>
                        <dd className="font-semibold">{r.value}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}