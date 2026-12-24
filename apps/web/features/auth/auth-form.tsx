'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { safeNextPath } from '@/lib/site';

import { signIn } from './auth-client';

const input = 'min-h-12 w-full rounded-md border border-line bg-paper px-3.5 text-[15px] outline-none focus:border-ink';

/** Email and password only: the admin's sign-in page (D-006). Customers have the card (sign-in-card.tsx). */
export function AuthForm({ afterSignIn }: { afterSignIn: string }): React.JSX.Element {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(form: FormData): Promise<void> {
    setBusy(true);
    setError(null);
    const problem = await signIn(String(form.get('email') ?? '').trim(), String(form.get('password') ?? ''));
    if (problem) {
      setError(problem.text);
      setBusy(false);
      return;
    }
    router.replace(safeNextPath(null, afterSignIn));
    router.refresh();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData(event.currentTarget));
      }}
      className="grid max-w-sm gap-4"
    >
      <label className="font-ui text-ink block text-[13px] font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className="font-ui text-ink block text-[13px] font-medium">
        Password
        <input name="password" type="password" required minLength={8} autoComplete="current-password" className={input} />
      </label>
      {error ? (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="bg-brand text-on-brand font-ui min-h-12 rounded-pill px-6 text-[15px] font-medium disabled:opacity-50"
      >
        Sign in
      </button>
    </form>
  );
}
