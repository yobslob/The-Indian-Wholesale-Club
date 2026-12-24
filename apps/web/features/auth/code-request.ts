import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).email();

/** What the sign-in card and the app send to /api/auth/code (D-234). */
export const codeRequest = z.discriminatedUnion('purpose', [
  z.object({ purpose: z.literal('signin'), email }),
  z.object({ purpose: z.literal('reset'), email }),
  z.object({
    purpose: z.literal('signup'),
    email,
    /** 72: more is cut off by the password store (bcrypt), so it is refused, not silently shortened. */
    password: z.string().min(8).max(72),
    fullName: z.string().trim().max(120).default(''),
  }),
]);
export type CodeRequest = z.infer<typeof codeRequest>;

/** Why no code went out, for the card to offer the next step. */
export type CodeProblem = 'email' | 'password' | 'exists' | 'no_account' | 'not_sent';
