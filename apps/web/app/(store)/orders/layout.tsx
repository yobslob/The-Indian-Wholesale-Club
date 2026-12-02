import { PlainPage } from '@/features/shell/header-lights';

/** Tracking an order and its page: no season dress here (D-219, header-lights.tsx). */
export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <>
      <PlainPage />
      {children}
    </>
  );
}
