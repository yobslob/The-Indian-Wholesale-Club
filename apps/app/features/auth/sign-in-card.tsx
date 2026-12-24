import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CodeBoxes, PasswordField } from './fields';

import { Button, ErrorText, Field } from '@/components/ui';
import { apiPost } from '@/lib/api';
import { supabase } from '@/lib/supabase';


type Step = 'signin' | 'create' | 'forgot' | 'code' | 'code-enter';
type Ask = { purpose: 'signin' | 'reset'; email: string } | { purpose: 'signup'; email: string; password: string; fullName: string };

const OFFLINE = "We can't reach the store just now. Check your connection and try again.";

/** As on the website (features/auth/auth-client.ts, D-234): `wrong` only for an answer that means it. */
function friendly(error: { status?: number } | null, wrong: string): string | null {
  if (!error) return null;
  if (error.status === 429) return 'Too many tries. Please wait a few minutes, then try again.';
  return !error.status || error.status >= 500 ? OFFLINE : wrong;
}

function Link({ label, onPress }: { label: string; onPress: () => void }): React.JSX.Element {
  return (
    <Text accessibilityRole="button" onPress={onPress} className="font-ui-semibold text-ink underline">
      {label}
    </Text>
  );
}

/**
 * The sign-in card in the app (D-089, D-091, D-095, D-234), the website's card in the app's controls: email and password,
 * or a code by email; "Forgot password?" and Create an account use the same emailed code, which our own server sends
 * (/api/auth/code) and is typed here. One card for everyone: admin mode is decided by the server after sign-in
 * (lib/session.tsx), never by anything typed here (D-006). `onDone` runs once signed in.
 */
export function SignInCard({
  why = 'To see your orders, saved pieces and addresses.',
  start = 'signin',
  onDone,
}: {
  why?: string;
  start?: 'signin' | 'create';
  onDone?: () => void;
}): React.JSX.Element {
  const [step, setStep] = useState<Step>(start);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  /** The code asked for (to send it again) and how many digits it has. */
  const [asked, setAsked] = useState<{ ask: Ask; digits: number; again: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const address = email.trim().toLowerCase();
  const go = (to: Step) => (): void => {
    setError(null);
    setStep(to);
  };

  async function run(call: () => Promise<string | null>): Promise<void> {
    setBusy(true);
    setError(null);
    const problem = await call().catch(() => OFFLINE);
    setBusy(false);
    setError(problem);
  }
  /** Emails a code and opens the screen to type it. */
  const askCode = async (ask: Ask): Promise<string | null> => {
    const res = await apiPost<{ digits: number }>('/api/auth/code', ask);
    if (!res.ok) return res.status === 0 ? OFFLINE : res.error;
    setCode('');
    setAsked((was) => ({ ask, digits: res.data.digits, again: (was?.again ?? -1) + 1 }));
    setStep('code-enter');
    return null;
  };

  const withPassword = async (): Promise<string | null> => {
    const { error: e } = await supabase.auth.signInWithPassword({ email: address, password });
    // signed up once, never confirmed: the password was right, so the code finishes the account
    if (e?.code === 'email_not_confirmed') return askCode({ purpose: 'signup', email: address, password, fullName: '' });
    const problem = friendly(e, 'Wrong email or password.');
    if (!problem) onDone?.();
    return problem;
  };

  const enter = async (): Promise<string | null> => {
    if (!asked) return null;
    const { error: e } = await supabase.auth.verifyOtp({ email: asked.ask.email, token: code, type: 'email' });
    const problem = friendly(e, "That code didn't work. Check it, or send a new one.");
    if (problem) return problem;
    if (asked.ask.purpose === 'reset') {
      const { error: set } = await supabase.auth.updateUser({ password });
      if (set && set.code !== 'same_password') return friendly(set, 'We could not save that password. Try a longer one.');
    }
    onDone?.();
    return null;
  };

  const submit = (): void => {
    if (step === 'code-enter') return void run(enter);
    if (!address) return setError('Enter your email.');
    if (step !== 'code' && password.length < 8) return setError('Enter a password of at least 8 characters.');
    if (step === 'signin') void run(withPassword);
    else if (step === 'create') void run(() => askCode({ purpose: 'signup', email: address, password, fullName: fullName.trim() }));
    else void run(() => askCode({ purpose: step === 'forgot' ? 'reset' : 'signin', email: address }));
  };

  const heading = (text: string): React.JSX.Element => (
    <Text accessibilityRole="header" className="font-heading text-[28px] leading-[31px] text-[#1D1A17]">
      {text}
    </Text>
  );
  const lead = (text: React.ReactNode): React.JSX.Element => <Text className="font-body text-ink-muted -mt-1 text-[15px] leading-[22px]">{text}</Text>;
  const emailField = (
    <Field label="Email" value={email} onChangeText={setEmail} autoComplete="email" textContentType="emailAddress" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
  );
  return (
    <View className="bg-surface gap-4 rounded-lg p-[22px]">
      {step === 'signin' ? (
        <>
          {heading('Sign in')}
          {lead(why)}
          {emailField}
          <PasswordField label="Password" value={password} onChangeText={setPassword} />
          <Pressable accessibilityRole="button" onPress={go('forgot')} className="-mt-2 min-h-8 items-end justify-center">
            <Text className="font-ui text-ink text-[13px] underline">Forgot password?</Text>
          </Pressable>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button label="Sign in" onPress={submit} disabled={busy} />
          <View className="flex-row items-center gap-3">
            <View className="bg-line h-px flex-1" />
            <Text className="font-ui text-ink-muted text-xs">or</Text>
            <View className="bg-line h-px flex-1" />
          </View>
          <Button kind="secondary" label="Email me a sign-in code" onPress={go('code')} />
          <Text className="font-body text-ink-muted text-center text-sm">
            New here? <Link label="Create an account" onPress={go('create')} />
          </Text>
        </>
      ) : step === 'create' ? (
        <>
          {heading('Create an account')}
          {lead('Save pieces and see every order in one place.')}
          <Field label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" textContentType="name" />
          {emailField}
          <PasswordField label="Password (8 or more characters)" value={password} onChangeText={setPassword} isNew />
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button label="Create account" onPress={submit} disabled={busy} />
          <Text className="font-body text-ink-muted text-center text-sm">
            Already have an account? <Link label="Sign in" onPress={go('signin')} />
          </Text>
        </>
      ) : step === 'forgot' || step === 'code' ? (
        <>
          {heading(step === 'forgot' ? 'Forgot password' : 'Sign in with a code')}
          {lead(step === 'forgot' ? "Choose a new password. We'll email you a code to confirm it." : "We'll email you a code. No password needed.")}
          {emailField}
          {step === 'forgot' ? <PasswordField label="New password (8 or more characters)" value={password} onChangeText={setPassword} isNew /> : null}
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button label="Send code" onPress={submit} disabled={busy} />
          <Text className="font-body text-ink-muted text-center text-sm">
            <Link label={step === 'forgot' ? 'Back to sign in' : 'Use a password instead'} onPress={go('signin')} />
          </Text>
        </>
      ) : (
        <>
          {heading('Enter the code')}
          {lead(
            <>
              We sent it to <Text className="font-ui-semibold text-ink">{address}</Text>. It can take a minute; look in spam too.
            </>,
          )}
          <CodeBoxes key={asked?.again} length={asked?.digits} onChange={setCode} />
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button label="Sign in" onPress={submit} disabled={busy || code.length !== (asked?.digits ?? 6)} />
          <Text className="font-body text-ink-muted text-center text-sm">
            <Link label="Send a new code" onPress={() => asked && void run(() => askCode(asked.ask))} /> · <Link label="Go back" onPress={go('signin')} />
          </Text>
        </>
      )}
    </View>
  );
}
