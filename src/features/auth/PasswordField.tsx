'use client';

import { useId, useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

interface Props {
  label: string;
  registration: UseFormRegisterReturn;
  autoComplete: 'new-password' | 'current-password';
  error?: string;
  hint?: string;
}

export function PasswordField({ label, registration, autoComplete, error, hint }: Props) {
  const id = useId();
  const [show, setShow] = useState(false);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          className="field-input pr-20"
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...registration}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          aria-label={`${show ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1 text-sm font-medium text-signal hover:underline"
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {error ? <p id={`${id}-err`} className="field-error">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-dim">{hint}</p>}
    </div>
  );
}