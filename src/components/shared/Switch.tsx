'use client';

interface Props {
  id: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}

export function Switch({ id, checked, onChange, label, hint }: Props) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p id={`${id}-label`} className="font-medium">{label}</p>
        {hint && <p id={`${id}-hint`} className="text-sm text-dim">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-7 w-12 shrink-0 rounded-full border transition-colors ${checked ? 'border-signal bg-signal' : 'border-line bg-raised'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${checked ? 'left-6 bg-signal-ink' : 'left-0.5 bg-dim'}`} />
      </button>
    </div>
  );
}
