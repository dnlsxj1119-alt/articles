export default function StepBadge({ step, label, muted }: { step: 1 | 2 | 3; label: string; muted?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
      <span
        className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
          muted ? "bg-slate-200 text-slate-500" : "bg-indigo-500 text-white"
        }`}
      >
        {step}
      </span>
      <span className={`text-xs font-semibold ${muted ? "text-slate-400" : "text-slate-700"}`}>
        {label}
      </span>
    </div>
  );
}
