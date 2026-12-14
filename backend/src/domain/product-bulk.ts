export const BULK_PRODUCT_ACTIONS = ['hide', 'publish', 'remove-sale', 'unfeature', 'discount'] as const;
export type BulkProductAction = typeof BULK_PRODUCT_ACTIONS[number];
export const MAX_BULK_PRODUCTS = 500;
export interface BulkProductUpdate { id: number; salePrice: number | null; isActive: boolean; featured: boolean }
export interface BulkProductResult { ids: number[]; updatedCount: number; action: BulkProductAction; products: BulkProductUpdate[] }
