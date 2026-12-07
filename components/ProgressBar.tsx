'use client';

/** Animated progress bar — width transitions smoothly as lessons complete. */
export function ProgressBar({ value, showLabel = true }: { value: number; showLabel?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Course progress ${pct} percent`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${pct === 100 ? 'bg-emerald-500' : 'bg-violet-600'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && <p className="mt-1.5 text-xs font-semibold text-slate-600">{pct}% complete</p>}
    </div>
  );
}
