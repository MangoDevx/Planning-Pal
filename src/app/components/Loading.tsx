// components/Loading.tsx
"use client";

export default function Loading({
  size = 40,
  label,
}: {
  size?: number;
  label?: string;
}) {
  const border = Math.max(2, Math.round(size * 0.1));
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className="animate-spin rounded-full border-indigo-200 border-t-indigo-600"
        style={{ width: size, height: size, borderWidth: border }}
        aria-label={label ?? "Loading"}
      />
      {label ? <div className="text-xs text-slate-500">{label}</div> : null}
    </div>
  );
}
