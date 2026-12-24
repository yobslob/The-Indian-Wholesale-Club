import { dressOf, LAUNCH } from '@/features/launch/words';

import { button, escapeHtml, frame, paragraph, small, type EmailContext } from './frame';

/**
 * D-240, D-241: "<State> is open", once, to whoever asked for it and to past customers (`customer`: never told they asked). A commercial email, so it carries the postal address and a working
 * way out (CAN-SPAM); `leave` is the person's own token. Every value is escaped.
 */
export function stateOpenEmail(
  state: { slug: string; name: string; address: string; leave: string; customer: boolean },
  ctx: EmailContext,
): { subject: string; html: string; leaveUrl: string } {
  const title = LAUNCH.hereLines(state.name).join(' ');
  const page = `${ctx.siteUrl}/unsubscribe?token=${encodeURIComponent(state.leave)}`;
  const body = [
    paragraph(escapeHtml(state.customer ? dressOf(state.slug).here : `You asked us to tell you. ${dressOf(state.slug).here}`)),
    button(`${ctx.siteUrl}/states/${encodeURIComponent(state.slug)}?utm_source=email&utm_medium=email&utm_campaign=${encodeURIComponent(state.slug)}-launch`, LAUNCH.shop(state.name)),
    small(`<a href="${escapeHtml(page)}" style="color:inherit">Take me off the list</a><br>${escapeHtml(`${ctx.siteName}, ${state.address}`)}`),
  ].join('\n');
  return {
    subject: title,
    html: frame(ctx, {
      title,
      orderLine: LAUNCH.open,
      heading: title,
      body,
      why: state.customer
        ? `You're getting this because you have ordered from ${ctx.siteName}. The link above stops emails like it.`
        : `You're getting this one email because you asked ${ctx.siteName} to tell you when ${state.name} opens.`,
    }),
    leaveUrl: `${ctx.siteUrl}/api/state-signup/leave?token=${encodeURIComponent(state.leave)}`,
  };
}
