'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { joinSaves } from '@/features/account/saved-store';
import { track } from '@/features/shell/track';

import { sendCode, signIn, verifyCode, type Problem } from './auth-client';
import { CodeBoxes, EmailField, field, input, linkButton, PasswordField, primary, secondary } from './fields';

import type { CodeRequest } from './code-request';

type Step = 'signin' | 'create' | 'forgot' | 'code' | 'code-enter';

/** The code page's words, by what the code is for. */
const ENTER: Record<CodeRequest['purpose'], { title: string; go: string }> = {
  signin: { title: 'Enter the code', go: 'Sign in' },
  signup: { title: 'Confirm your email', go: 'Finish' },
  reset: { title: 'Enter the code', go: 'Next' },
};

/**
 * The sign-in card (D-089, D-091, D-234): on the profile page when signed out, and centred on /login and /signup. Sign in
 * with email and password (an eye shows the password), or with a code by email; "Forgot password?" and Create an account
 * use the same emailed code, typed on this page, so nobody has to open a link or start again in another browser. A
 * problem says what is wrong and offers the next step. After signing in it goes to `next`, or stays where it is.
 */
export function SignInCard({
  start = 'signin',
  next = null,
}: {
  start?: 'signin' | 'create';
  next?: string | null;
}): React.JSX.Element {
  const router = useRouter();
  const [step, setStep] = useState<Step>(start);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  /** The code asked for (to send it again) and how many digits it has. */
  const [asked, setAsked] = useState<{ ask: CodeRequest; digits: number; again: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem | null>(null);

  const go = (to: Step) => (): void => {
    setError(null);
    setStep(to);
  };
  const done = async (): Promise<void> => {
    await joinSaves().catch(() => undefined);
    if (next) router.replace(next);
    router.refresh();
  };

  /** One call at a time: busy while it runs, its problem shown. */
  async function run(call: () => Promise<Problem | null>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      setError(await call());
    } finally {
      setBusy(false);
    }
  }

  /** Emails a code and opens the page to type it. */
  const askCode = async (ask: CodeRequest): Promise<Problem | null> => {
    const sent = await sendCode(ask);
    if ('text' in sent) return sent;
    setCode('');
    setAsked((was) => ({ ask, digits: sent.digits, again: (was?.again ?? -1) + 1 }));
    setStep('code-enter');
    return null;
  };

  const withPassword = async (address: string, password: string): Promise<Problem | null> => {
    const problem = await signIn(address, password);
    // signed up once, never confirmed: their password was right, so the code finishes the account
    if (problem?.next === 'confirm') return askCode({ purpose: 'signup', email: address, password, fullName: '' });
    if (problem) return problem;
    track('login', { method: 'password' });
    await done();
    return null;
  };

  const enter = async (): Promise<Problem | null> => {
    if (!asked) return null;
    const problem = await verifyCode(asked.ask.email, code);
    if (problem) return problem;
    if (asked.ask.purpose === 'reset') {
      router.push(`/account/password${next ? `?next=${encodeURIComponent(next)}` : ''}`);
      return null;
    }
    if (asked.ask.purpose === 'signup') track('sign_up', { method: 'password' });
    else track('login', { method: 'code' });
    await done();
    return null;
  };

  function submit(form: FormData): void {
    const text = (k: string): string => String(form.get(k) ?? '').trim();
    const address = (text('email') || email).toLowerCase();
    const password = String(form.get('password') ?? '');
    setEmail(address);
    if (step === 'signin') void run(() => withPassword(address, password));
    else if (step === 'forgot') void run(() => askCode({ purpose: 'reset', email: address }));
    else if (step === 'code') void run(() => askCode({ purpose: 'signin', email: address }));
    else if (step === 'create') void run(() => askCode({ purpose: 'signup', email: address, password, fullName: text('fullName') }));
    else void run(enter);
  }

  const heading = (text: string): React.JSX.Element => (
    <h1 className="font-heading m-0 mb-1.5 text-[clamp(28px,2.6vw,40px)] font-medium leading-[1.1] tracking-[-0.02em] text-[#1D1A17]">
      {text}
    </h1>
  );
  const lead = (content: React.ReactNode): React.JSX.Element => (
    <p className="text-ink-muted font-body mb-5 text-[15px]">{content}</p>
  );
  const alt = (content: React.ReactNode): React.JSX.Element => (
    <p className="text-ink-muted font-body mt-4 text-center text-sm">{content}</p>
  );
  const errorLine = error ? (
    <p className="text-danger mb-3 text-sm" role="alert">
      {error.text}{' '}
      {error.next === 'create' ? (
        <button type="button" onClick={go('create')} className={linkButton}>
          Create an account
        </button>
      ) : error.next === 'signin' ? (
        <button type="button" onClick={go('signin')} className={linkButton}>
          Sign in
        </button>
      ) : null}
    </p>
  ) : null;

  return (
    <div className="grid place-items-center py-[clamp(16px,4vw,64px)]">
      <form
        noValidate={step === 'code-enter'}
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
        className="bg-surface w-full max-w-[440px] rounded-lg p-[clamp(24px,3vw,36px)]"
      >
        {step === 'signin' ? (
          <>
            {heading('Sign in')}
            {lead('To see your orders, saved pieces and addresses.')}
            <EmailField value={email} />
            <PasswordField label="Password" name="password" autoComplete="current-password" />
            <button
              type="button"
              onClick={go('forgot')}
              className="font-ui -mt-1.5 mb-4 ml-auto block min-h-7 text-[13px] font-medium underline underline-offset-[3px]"
            >
              Forgot password?
            </button>
            {errorLine}
            <button type="submit" disabled={busy} className={primary}>
              Sign in
            </button>
            <p className="font-ui text-ink-muted before:bg-line after:bg-line my-4 mb-1.5 flex items-center gap-3 text-xs font-medium before:h-px before:flex-1 after:h-px after:flex-1">
              or
            </p>
            <button type="button" onClick={go('code')} className={secondary}>
              Email me a sign-in code
            </button>
            {alt(
              <>
                New here?{' '}
                <button type="button" onClick={go('create')} className={linkButton}>
                  Create an account
                </button>
              </>,
            )}
          </>
        ) : step === 'create' ? (
          <>
            {heading('Create an account')}
            {lead('Save pieces and see every order in one place.')}
            <label className={field}>
              Full name
              <input name="fullName" required autoComplete="name" className={input} />
            </label>
            <EmailField value={email} />
            <PasswordField
              label="Password (8 or more characters)"
              name="password"
              autoComplete="new-password"
            />
            {errorLine}
            <button type="submit" disabled={busy} className={primary}>
              Create account
            </button>
            {alt(
              <>
                Already have an account?{' '}
                <button type="button" onClick={go('signin')} className={linkButton}>
                  Sign in
                </button>
              </>,
            )}
          </>
        ) : step === 'forgot' ? (
          <>
            {heading('Forgot password')}
            {lead("We'll email you a code. Type it here, then choose a new one.")}
            <EmailField value={email} />
            {errorLine}
            <button type="submit" disabled={busy} className={primary}>
              Send code
            </button>
            {alt(
              <button type="button" onClick={go('signin')} className={linkButton}>
                Back to sign in
              </button>,
            )}
          </>
        ) : step === 'code' ? (
          <>
            {heading('Sign in with a code')}
            {lead("We'll email you a code. No password needed.")}
            <EmailField value={email} />
            {errorLine}
            <button type="submit" disabled={busy} className={primary}>
              Send code
            </button>
            {alt(
              <button type="button" onClick={go('signin')} className={linkButton}>
                Use a password instead
              </button>,
            )}
          </>
        ) : (
          <>
            {heading(asked ? ENTER[asked.ask.purpose].title : 'Enter the code')}
            {lead(
              <>
                We sent it to <b className="font-semibold text-black">{email}</b>. It can take a minute; look in spam too.
              </>,
            )}
            <CodeBoxes key={asked?.again} length={asked?.digits ?? 6} onChange={setCode} />
            {asked && asked.again > 0 && !error ? (
              <p className="text-ink-muted mb-3 text-sm" role="status">
                A new code is on its way. Only the newest one works.
              </p>
            ) : null}
            {errorLine}
            <button type="submit" disabled={busy || code.length !== (asked?.digits ?? 6)} className={primary}>
              {asked ? ENTER[asked.ask.purpose].go : 'Sign in'}
            </button>
            {alt(
              <>
                <button type="button" disabled={busy || !asked} onClick={() => asked && void run(() => askCode(asked.ask))} className={linkButton}>
                  Send a new code
                </button>
                {' · '}
                <button type="button" onClick={go(asked?.ask.purpose === 'signup' ? 'create' : 'signin')} className={linkButton}>
                  Go back
                </button>
              </>,
            )}
          </>
        )}
      </form>
    </div>
  );
}
