import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { OrderDetail } from '@repo/db/store';

import { Body, Button, ErrorText } from '@/components/ui';
import { apiPost } from '@/lib/api';

/** As on the website (D-239): one to five stars for each piece that arrived, once, no words. Same server API. */
export function RatePieces({
  ratings,
  items,
  orderNumber,
  email,
  onChanged,
}: {
  ratings: NonNullable<OrderDetail['actions']>['ratings'];
  items: OrderDetail['items'];
  orderNumber: string;
  email: string;
  onChanged?: () => void;
}): React.JSX.Element | null {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [sent, setSent] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (ratings.length === 0) return null;

  async function send(itemId: string, stars: number): Promise<void> {
    setBusy(true);
    setError(null);
    const res = await apiPost<{ ok: true }>('/api/orders/rate', { orderNumber, email, itemId, stars });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSent((was) => ({ ...was, [itemId]: stars }));
    onChanged?.();
  }

  return (
    <View className="border-line gap-3 rounded-lg border p-4">
      <Text className="font-ui text-ink text-[15px]">How was it?</Text>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {ratings.map((r) => {
        const name = items.find((i) => i.id === r.item_id)?.product_name ?? 'A piece';
        const given = r.stars ?? sent[r.item_id] ?? null;
        const now = given ?? picked[r.item_id] ?? 0;
        return (
          <View key={r.item_id} className="gap-1">
            <Body>{name}</Body>
            <View className="flex-row items-center">
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={`${n === 1 ? '1 star' : `${n} stars`} for ${name}`}
                  accessibilityState={{ selected: now === n, disabled: given !== null }}
                  disabled={given !== null || busy}
                  onPress={() => setPicked((was) => ({ ...was, [r.item_id]: n }))}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Text className={`text-[26px] ${n <= now ? 'text-brand' : 'text-line'}`}>★</Text>
                </Pressable>
              ))}
              {given !== null ? <Body muted>Thank you.</Body> : null}
            </View>
            {given === null && now > 0 ? (
              <Button kind="secondary" label={busy ? 'Sending…' : 'Send'} disabled={busy} onPress={() => void send(r.item_id, now)} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
