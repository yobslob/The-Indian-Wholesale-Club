import { PlainPage } from '@/features/shell/header-lights';

/** The customer's own pages: no season dress here (D-219, header-lights.tsx). */
export default function AccountLayout({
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
