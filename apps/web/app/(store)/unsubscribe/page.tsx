import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Emails about a state opening', robots: { index: false } };

type SearchParams = Promise<{ token?: string; done?: string }>;

/** D-240: the way out in the opening's email. A button, not the link itself: mail scanners open links. */
export default async function UnsubscribePage({ searchParams }: { searchParams: SearchParams }): Promise<React.JSX.Element> {
  const { token, done } = await searchParams;
  return (
    <div className="mx-auto max-w-[46ch] space-y-5 py-10">
      <h1 className="font-heading text-[clamp(26px,2.4vw,38px)] font-medium leading-tight tracking-[-0.025em]">
        {done ? 'You are off the list.' : 'No more emails about states opening?'}
      </h1>
      {done ? (
        <p>We deleted your address from it. Emails about an order you placed still reach you.</p>
      ) : token ? (
        <form method="post" action={`/api/state-signup/leave?token=${encodeURIComponent(token)}`} className="space-y-5">
          <p>We delete your address from every state&rsquo;s list. Emails about an order you placed still reach you.</p>
          <button type="submit" className="bg-brand text-on-brand font-ui min-h-12 rounded-pill px-6 text-[15px] font-medium">
            Take me off the list
          </button>
        </form>
      ) : (
        <p>Open the link in our email again: it names your address.</p>
      )}
    </div>
  );
}
