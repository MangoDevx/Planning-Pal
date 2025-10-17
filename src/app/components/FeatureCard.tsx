interface FeatureCardProps {
  title: string;
  desc: string;
}

export function FeatureCard({ title, desc }: FeatureCardProps) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow flex flex-col">
      <div className="mb-2 h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500" />
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600">{desc}</p>
    </div>
  );
}
