import { formatUsd } from './checkout';

/** D-235: asking for a delivered piece to be replaced; the words the website and the app share (Claude's drafts, D-019). */
export type ReplaceReason = 'damaged' | 'wrong' | 'other_option';

export const REPLACE_REASONS: readonly { reason: ReplaceReason; label: string }[] = [
  { reason: 'damaged', label: 'It arrived damaged' },
  { reason: 'wrong', label: 'It is not what I ordered' },
  { reason: 'other_option', label: 'I need another size or colour' },
];

/** How a request stands. 'received' and 'refunded' are only on requests made before D-235. */
export const REPLACE_STATUS: Record<'requested' | 'received' | 'refunded' | 'rejected' | 'replaced', string> = {
  requested: 'Asked for. We answer by email with the next steps.',
  received: 'We have it. We will email you.',
  refunded: 'Refunded.',
  rejected: 'We could not replace this one. Reply to your order email and we will talk it through.',
  replaced: 'Your replacement is on its way.',
};

/** A piece that came damaged or wrong is ours to put right (the founder, 2026-12-24): the customer pays nothing. */
export const REPLACE_FREE = 'There is nothing to pay.';

/** What another size or colour costs, on every page and order alike. */
export const replaceFeeSentence = (feeCents: number | null | undefined): string =>
  `${
    feeCents
      ? `Exchanging it across the sea has an overseas handling fee of ${formatUsd(feeCents)}.`
      : 'Exchanging it across the sea has an overseas handling fee. We email you the amount first.'
  } Nothing is charged until you say yes.`;
