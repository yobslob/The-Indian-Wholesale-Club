import { escapeHtml, frame, paragraph, small, TEXT, type EmailContext } from './frame';

/** Why the customer gets a code (D-234). One kind of email for all three: a code to type, never a link to open. */
export type CodePurpose = 'signin' | 'signup' | 'reset';

const WORDS: Record<CodePurpose, { subject: string; heading: string; ask: string }> = {
  signin: { subject: 'is your sign-in code', heading: 'Your sign-in code', ask: 'Type this code on the page where you asked for it:' },
  signup: { subject: 'is your code to finish signing up', heading: 'Welcome home', ask: 'Type this code on the sign-up page to finish your account:' },
  reset: { subject: 'is your code to set a new password', heading: 'Set a new password', ask: 'Type this code on the page where you asked for it, then choose a new password:' },
};

/**
 * The sign-in code's email (D-234; draft words, D-019). A code works whatever opens the email: a link died when a phone's
 * mail app opened it in another browser, or when a mail scanner opened it first. The code leads the subject, so it can be
 * read from the notification. Pure, so it has unit tests (tests/sign-in-code.test.ts).
 */
export function signInCodeEmail(purpose: CodePurpose, code: string, ctx: EmailContext): { subject: string; html: string } {
  const w = WORDS[purpose];
  return {
    subject: `${code} ${w.subject}`,
    html: frame(ctx, {
      title: w.heading,
      orderLine: ctx.siteName,
      heading: w.heading,
      body:
        paragraph(w.ask) +
        `<p style="margin:0 0 18px;${TEXT};font-size:34px;font-weight:700;letter-spacing:8px">${escapeHtml(code)}</p>` +
        small("It works once, for a short while. If you didn't ask for it, you can ignore this email: nobody can get in without it. We never ask for it by phone or email."),
      why: `You're getting this because someone typed this address on ${ctx.siteName}.`,
    }),
  };
}
