import { Text, View } from 'react-native';

import { ratingsFrom } from '@repo/shared/domain';

import type { ReviewsSummary } from '@repo/db/store';

import { Heading } from '@/components/ui';

/** Ratings on the product screen, as on the website (D-239): only from customers who received it; nothing until there is one. */
export function ReviewsSection({ reviews }: { reviews: ReviewsSummary }): React.JSX.Element | null {
  if (reviews.count === 0 || reviews.average === null) return null;
  const n = Math.round(reviews.average);
  const average = reviews.average.toFixed(1);
  return (
    <View className="gap-4 pt-2">
      <Heading>Ratings</Heading>
      <View className="bg-surface gap-1 rounded-lg p-5">
        <Text className="font-heading text-ink text-[52px] leading-[56px]">{average}</Text>
        <Text accessibilityLabel={`${average} out of 5`} className="text-brand text-base tracking-[2px]">
          {'★'.repeat(n)}
          <Text className="text-line">{'★'.repeat(5 - n)}</Text>
        </Text>
        <Text className="font-body text-ink-muted text-sm">{ratingsFrom(reviews.count)}</Text>
      </View>
    </View>
  );
}
