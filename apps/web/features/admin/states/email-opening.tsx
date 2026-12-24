'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { emailStateOpenAction } from '../actions/states';
import { Modal } from '../modal';
import { button, secondaryButton } from '../styles';

/** Far more than any list needs: only a stop. */
const MOST_CALLS = 500;

/**
 * "<State> is open" to everyone who asked, or to them and every past customer (D-241, once a state), in batches; the outbox
 * sends about 20 a minute. The second button asks first: an email cannot be called back.
 */
export function EmailOpening({
  stateId,
  name,
  waiting,
  customers,
  told,
}: {
  stateId: string;
  name: string;
  waiting: number;
  customers: number;
  told: boolean;
}): React.JSX.Element {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  async function run(everyone: boolean): Promise<void> {
    setAsking(false);
    setBusy(true);
    let sent = 0;
    for (let i = 0; i < MOST_CALLS; i++) {
      const r = await emailStateOpenAction(stateId, everyone);
      if (r.error) {
        setSaid(r.error);
        setBusy(false);
        return;
      }
      sent += r.queued;
      setSaid(`${sent.toLocaleString('en-US')} on their way`);
      if (r.left === 0 || r.queued === 0) break;
    }
    setBusy(false);
    router.refresh();
  }

  const many = customers.toLocaleString('en-US');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={button} disabled={busy || waiting === 0} onClick={() => void run(false)}>
        {busy ? 'Sending…' : `Email the ${waiting} who asked`}
      </button>
      <button
        type="button"
        className={secondaryButton}
        disabled={busy || told || customers === 0}
        onClick={() => setAsking(true)}
      >
        {told ? 'Past customers have been told' : `Email all ${many} past customers too…`}
      </button>
      {said ? (
        <p role="status" className="m-0 text-[13px]">
          {said}
        </p>
      ) : null}
      {asking ? (
        <Modal title={`Email every past customer that ${name} is open?`} onClose={() => setAsking(false)}>
          <p className="mb-3 text-[14px] leading-[1.5]">
            {many} people who have ordered, and the {waiting} who asked: one email each, once for {name}, with a link that
            stops them. Whoever stopped them before is left out. It cannot be called back.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAsking(false)} className={secondaryButton}>
              Not now
            </button>
            <button type="button" data-autofocus onClick={() => void run(true)} className={button}>
              Send to everyone
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
