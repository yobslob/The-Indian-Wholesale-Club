import { Text } from 'react-native';

import { USD_NOTE } from '@repo/shared/domain';

import { useCountry } from './country';

/** D-244: the small line where US dollars first show to a shopper who has been seeing their own (the website's UsdNote). */
export function UsdNote(): React.JSX.Element | null {
  const { estimates } = useCountry();
  return estimates ? <Text className="font-ui text-ink-muted text-[11.5px] leading-4">{USD_NOTE}</Text> : null;
}
