type Props = React.PropsWithChildren<{ title: string; right?: React.ReactNode; className?: string }>;

export default function DashboardCard({ title, right, className, children }: Props) {
    return (
        <section className={`dashboard-card ${className ?? ""}`}>
            <h3 className="flex items-center justify-between">
                <span>{title}</span>
                {right}
            </h3>
            <div className="body">{children}</div>
        </section>
    );
}