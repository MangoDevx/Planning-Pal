"use client";
interface FeatureCardProps {
  title: string;
  desc: string;
  icon?: React.ReactNode;
}

export function FeatureCard({ title, desc, icon }: FeatureCardProps) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:bg-white">
      <div className="flex items-center gap-3 mb-2">
        {icon && (
          <div className="h-8 w-8 flex items-center justify-center">{icon}</div>
        )}
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      </div>
      <p className="text-sm text-slate-600">{desc}</p>
    </div>
  );
}
