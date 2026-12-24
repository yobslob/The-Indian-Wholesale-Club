import { useState } from 'react';
import { Text, View } from 'react-native';

import { REPLACE_FREE, REPLACE_REASONS, REPLACE_STATUS, replaceFeeSentence, type ReplaceReason } from '@repo/shared/domain';

import type { OrderDetail } from '@repo/db/store';

import { Body, Button, ErrorText, Field } from '@/components/ui';
import { apiPost } from '@/lib/api';

/**
 * As on the website (D-235): ask for a delivered piece to be replaced. A person answers by email; damaged or wrong
 * costs nothing, another size or colour an overseas handling fee. Nothing is charged here. Same server API.
 */
export function ReplacePiece({
  actions,
  items,
  orderNumber,
  email,
  onChanged,
}: {
  actions: NonNullable<OrderDetail['actions']>;
  items: OrderDetail['items'];
  orderNumber: string;
  email: string;
  onChanged?: () => void;
}): React.JSX.Element | null {
  const [picked, setPicked] = useState<{ itemId: string; reason: ReplaceReason } | null>(null);
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Asked for just now: the guest's order page has no reload of its own. */
  const [asked, setAsked] = useState<string[]>([]);
  const open = actions.replacements.filter((r) => r.can_ask || r.status !== null);
  if (open.length === 0) return null;

  async function ask(): Promise<void> {
    if (!picked) return;
    setBusy(true);
    setError(null);
    const res = await apiPost<{ ok: true }>('/api/orders/replace', { orderNumber, email, ...picked, wish: wish.trim() });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setAsked((was) => [...was, picked.itemId]);
    setPicked(null);
    setWish('');
    onChanged?.();
  }

  return (
    <View className="border-line gap-3 rounded-lg border p-4">
      <Text className="font-ui text-ink text-[15px]">Need a replacement?</Text>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {open.map((r) => {
        const item = items.find((i) => i.id === r.item_id);
        const status = r.status ?? (asked.includes(r.item_id) ? 'requested' : null);
        return (
          <View key={r.item_id} className="gap-2">
            <Body>{item ? `${item.product_name} (${item.variant_label})` : 'A piece'}</Body>
            {status ? (
              <Body muted>{REPLACE_STATUS[status]}</Body>
            ) : picked?.itemId === r.item_id ? (
              <View className="gap-2">
                <Field
                  label={picked.reason === 'other_option' ? 'Which size or colour do you need?' : 'What is wrong with it?'}
                  value={wish}
                  onChangeText={setWish}
                  maxLength={500}
                  multiline
                />
                <Body muted>{picked.reason === 'other_option' ? replaceFeeSentence(actions.replace_fee_cents) : REPLACE_FREE}</Body>
                <Button
                  kind="secondary"
                  label={busy ? 'Sending…' : 'Ask for a replacement'}
                  disabled={busy || wish.trim().length < 2}
                  onPress={() => void ask()}
                />
                <Button kind="link" label="Not now" disabled={busy} onPress={() => setPicked(null)} />
              </View>
            ) : (
              REPLACE_REASONS.filter((x) => x.reason !== 'other_option' || r.other_option).map((x) => (
                <Button
                  key={x.reason}
                  kind="link"
                  label={x.label}
                  onPress={() => {
                    setError(null);
                    setPicked({ itemId: r.item_id, reason: x.reason });
                  }}
                />
              ))
            )}
          </View>
        );
      })}
    </View>
  );
}
