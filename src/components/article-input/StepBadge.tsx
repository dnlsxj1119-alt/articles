export default function StepBadge({ step, label, muted }: { step: 1 | 2 | 3; label: string; muted?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
      <span
        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          muted ? "bg-slate-200 text-slate-500" : "bg-slate-900 text-white"
        }`}
      >
        STEP {step}
      </span>
      <span className={`text-xs font-medium ${muted ? "text-slate-400" : "text-slate-500"}`}>{label}</span>
    </div>
  );
}
