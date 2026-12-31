import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { memo, useState } from 'react';
import { Dimensions, Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { regionSegment } from '@repo/shared/domain';
import tokens from '@repo/tokens';

import type { ProductCard as ProductCardData, RegionProductCard } from '@repo/db/store';

import { Photo } from '@/components/photo';
import { useBag } from '@/features/cart/store';
import { useCountry } from '@/features/shell/country';
import { useDeliveryLine } from '@/features/shell/days';

type CardData = ProductCardData & Partial<Pick<RegionProductCard, 'available' | 'quick_add'>>;

/**
 * The card's + on its photo (D-080): a product with one variant in stock goes straight into the bag (quick_add from
 * store_*); anything else opens the product to choose. Prices here are for display only: checkout re-prices on the
 * server.
 */
function QuickAdd({ product }: { product: CardData }): React.JSX.Element {
  const add = useBag((s) => s.add);
  const [added, setAdded] = useState(false);
  // D-116: a press squeezes the + and it springs back filled with the brand colour, a check in it.
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const round =
    'bg-paper border-line absolute bottom-2.5 right-2.5 h-10 w-10 items-center justify-center rounded-full border';
  if (product.available === 0) {
    return (
      <View className="bg-paper rounded-pill absolute bottom-2.5 right-2.5 px-3 py-1.5">
        <Text className="font-ui text-ink-muted text-xs">Sold out</Text>
      </View>
    );
  }
  const quick = product.quick_add;
  if (!quick) {
    return (
      <Link
        href={{
          pathname: '/product/[region]/[slug]',
          params: { region: regionSegment(product.region_slug), slug: product.slug },
        }}
        asChild
      >
        <Pressable accessibilityLabel={`Choose options for ${product.name}`} className={round}>
          <Ionicons name="add" size={20} color={tokens.colors.ink} />
        </Pressable>
      </Link>
    );
  }
  return (
    <Animated.View className="absolute bottom-2.5 right-2.5" style={pressStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          added ? `${product.name} added to your bag` : `Add ${product.name} to your bag`
        }
        className={`h-10 w-10 items-center justify-center rounded-full border ${added ? 'bg-brand border-brand' : 'bg-paper border-line'}`}
        onPressIn={() => {
          if (!reduce) scale.value = withTiming(0.86, { duration: 90 });
        }}
        onPressOut={() => {
          if (!reduce) scale.value = withSpring(1, { damping: 9, stiffness: 300 });
        }}
        onPress={() => {
          add(
            {
              variantId: quick.variant_id,
              productId: product.id,
              productName: product.name,
              productSlug: product.slug,
              regionSlug: product.region_slug,
              regionName: product.region_name,
              variantLabel: quick.label,
              unitPriceCents: quick.price_cents,
              imagePath: product.primary_image_path,
            },
            1,
          );
          setAdded(true);
          if (!reduce)
            scale.value = withSequence(
              withTiming(1.18, { duration: 120 }),
              withSpring(1, { damping: 7, stiffness: 260 }),
            );
        }}
      >
        <Ionicons
          name={added ? 'checkmark' : 'add'}
          size={20}
          color={added ? tokens.colors['on-brand'] : tokens.colors.ink}
        />
      </Pressable>
    </Animated.View>
  );
}

/**
 * The founder's reference card (D-050): a rounded 3 : 4 photo with a round + on it (D-080), then the name and price ·
 * region and its delivery days (D-187) across the card's full width. `row` is the fixed width for a sideways row (D-062); otherwise it fills half
 * the screen in a two-column grid. `corner` sits top right on the photo (Saved's heart, D-089). No entry animation:
 * dozens of cards animating at once made scrolling stutter.
 */
export const ProductCard = memo(function ProductCard({
  product,
  badge,
  layout = 'grid',
  corner,
}: {
  product: CardData;
  badge?: string;
  layout?: 'grid' | 'row' | 'fill';
  corner?: React.ReactNode;
}): React.JSX.Element {
  const width = layout === 'row' ? 'w-[164px]' : layout === 'fill' ? 'flex-1' : 'w-[48%]';
  const days = useDeliveryLine(product.product_type);
  // D-208: the card's price in the shopper's country (its own, asked for abroad)
  const money = useCountry();
  const local = money.cents(product.price_cents, { product: product.id });
  return (
    <View className={`${width} gap-2.5`}>
      <View>
        <Link
          href={{
            pathname: '/product/[region]/[slug]',
            params: { region: regionSegment(product.region_slug), slug: product.slug },
          }}
          asChild
        >
          <Pressable
            accessibilityLabel={product.name}
            className={`${product.product_type === 'food' ? 'bg-tile' : 'bg-land'} aspect-[3/4] overflow-hidden rounded-[18px]`}
          >
            {product.primary_image_path ? (
              <Photo
                path={product.primary_image_path}
                width={layout === 'row' ? 164 : Dimensions.get('window').width / 2}
                transition={150}
                recyclingKey={product.id}
                accessibilityIgnoresInvertColors
              />
            ) : (
              <Text className="font-ui text-ink-muted m-auto text-xs">Photo coming soon</Text>
            )}
            {badge ? (
              <View className="bg-paper rounded-pill absolute left-2.5 top-2.5 px-2.5 py-1">
                <Text className="font-ui text-ink text-[11px]">{badge}</Text>
              </View>
            ) : null}
            {product.pack ? (
              // D-122: a food piece's pack size on its photo
              <View className="bg-paper/80 rounded-pill absolute bottom-2.5 left-2.5 px-2.5 py-1">
                <Text className="font-ui-semibold text-ink text-[11px]">{product.pack}</Text>
              </View>
            ) : null}
          </Pressable>
        </Link>
        <QuickAdd product={product} />
        {corner ? <View className="absolute right-2.5 top-2.5">{corner}</View> : null}
      </View>
      <View className="px-1">
        <Text numberOfLines={2} className="font-ui-semibold text-ink text-[13.5px] leading-[18px]">
          {product.name}
        </Text>
        <Text className="font-body text-ink-muted text-[12.5px]">
          {/* D-190: as on the website's card */}
          {product.offer && local !== null ? <Text className="line-through">{money.formatWas(product.price_cents, product.product_type, { product: product.id })} </Text> : null}
          <Text className={product.offer ? 'font-ui-semibold text-brand' : undefined}>{money.format(product.price_cents, { product: product.id })}</Text>
          {product.region_name ? ` · ${product.region_name}` : null}
        </Text>
        {days ? <Text className="font-body text-ink-muted text-[12px]">{days}</Text> : null}
      </View>
    </View>
  );
});

/** Two equal columns (the reference grid on a phone). */
export function Grid({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <View className="flex-row flex-wrap justify-between gap-y-6">{children}</View>;
}
