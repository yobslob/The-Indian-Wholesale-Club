/**
 * Admin reads/writes on base tables. Use the ADMIN'S OWN signed-in client: RLS
 * (`is_admin()` = role + allowlist, INV-7) is the real gate, so these functions
 * return nothing / fail for anyone else. Import only from admin code
 * (apps/web/app/admin, admin screens in the app). Never from storefront code.
 */
export * from './after-sales';
export * from './auto-sourcing';
export * from './catalog';
export * from './categories';
export * from './commerce';
export * from './operations';
export * from './refunds';
export * from './sourcing';
export * from './supply';
export * from './shop-orders';
export * from './photos';
export * from './store-pages';
export * from './bulk';
export * from './shipments';
export * from './home-photos';
export * from './recipe-pick';
export * from './recipes';
export * from './send-home';
export * from './ship-countries';
export * from './states';
export * from './category-sales';
export * from './store-foods';
export * from './desk';
