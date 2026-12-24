import { unwrap, type IwcClient } from '../client';

/** D-240: an email that asked to hear when a closed state opens; false when the state is not closed. Service role only. */
export async function joinStateWaitlist(
  service: IwcClient,
  input: { state: string; email: string; consent: string },
): Promise<boolean> {
  return unwrap(
    await service.rpc('join_state_waitlist', {
      p_region_slug: input.state,
      p_email: input.email,
      p_consent: input.consent,
    }),
  );
}

/** The link in the opening's email: that address leaves every state's list. An unknown token changes nothing. */
export async function leaveStateWaitlist(service: IwcClient, token: string): Promise<void> {
  unwrap(await service.rpc('leave_state_waitlist', { p_token: token }));
}

/** What the opening's email says besides its own words: the state's name and the postal address the law asks for. */
export async function getStateOpenEmail(
  service: IwcClient,
  slug: string,
): Promise<{ name: string; address: string } | null> {
  const [region, address] = await Promise.all([
    service.from('regions').select('name').eq('slug', slug).maybeSingle(),
    service.from('business_details').select('value, is_placeholder').eq('key', 'postal_address').maybeSingle(),
  ]);
  const name = unwrap(region)?.name;
  const at = unwrap(address);
  return name && at && !at.is_placeholder && at.value.trim() ? { name, address: at.value.trim() } : null;
}
