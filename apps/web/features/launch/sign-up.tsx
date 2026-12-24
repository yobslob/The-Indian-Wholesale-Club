'use client';

import { useId, useState } from 'react';

import { track } from '@/features/shell/track';

import { SIGN_UP } from './words';

/**
 * D-240: "Tell me when Punjab opens": an email and the state it is about, nothing more (app/api/state-signup). `dark`: on the
 * hero's night. The answer takes the form's place, so nothing around it moves much.
 */
export function StateSignUp({
  state,
  name,
  dark = false,
}: {
  state: string;
  name: string;
  dark?: boolean;
}): React.JSX.Element {
  const id = useId();
  const [phase, setPhase] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState<string | null>(null);

  async function submit(form: FormData): Promise<void> {
    const email = String(form.get('email') ?? '').trim();
    setPhase('busy');
    setError(null);
    try {
      const res = await fetch('/api/state-signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ state, email, company: form.get('company') }),
      });
      if (res.ok) {
        track('state_signup', { state });
        setPhase('done');
        return;
      }
      setError(res.status === 400 ? SIGN_UP.notEmail : SIGN_UP.failed);
    } catch {
      setError(SIGN_UP.failed);
    }
    setPhase('ask');
  }

  if (phase === 'done') {
    return (
      <p role="status" className="font-ui m-0 text-[15px] font-medium">
        {SIGN_UP.done(name)}
      </p>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
      className="font-ui w-full max-w-[420px]"
      data-state-signup={state}
    >
      <label htmlFor={id} className="mb-2 block text-[14px] font-medium">
        {SIGN_UP.label(name)}
      </label>
      <span className="border-line bg-paper text-ink rounded-pill focus-within:border-ink flex min-h-12 items-center gap-1 border p-1 pl-4">
        <input
          id={id}
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          inputMode="email"
          placeholder="you@email.com"
          className="min-w-0 flex-1 bg-transparent text-[16px] outline-none"
        />
        {/* people never see it; a script fills it in and is ignored */}
        <input
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <button
          type="submit"
          disabled={phase === 'busy'}
          className="bg-brand text-on-brand rounded-pill min-h-11 px-5 text-[15px] font-medium disabled:opacity-60"
        >
          {SIGN_UP.button}
        </button>
      </span>
      {error ? (
        <span role="alert" className={`mt-2 block text-[13px] ${dark ? '' : 'text-danger'}`}>
          {error}
        </span>
      ) : (
        <small
          className={`mt-2 block text-[12px] leading-snug ${dark ? 'opacity-80' : 'text-ink-muted'}`}
        >
          {SIGN_UP.consent(name)}
        </small>
      )}
    </form>
  );
}
