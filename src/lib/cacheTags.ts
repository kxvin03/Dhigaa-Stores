/** Cache tag for catalogue reads; admin product/category/parameter/row writes call revalidateTag(CATALOG_TAG). */
export const CATALOG_TAG = 'catalog';
/** Upper bound on how stale a cached catalogue read can be if a tag revalidation is missed. */
export const CATALOG_TTL = 300;
