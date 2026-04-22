export const PRODUCT_CATALOG_PORT = Symbol('ProductCatalogPort');

export interface ProductSnapshot {
  id: string;
  name: string;
  unitPriceAmount: number;
  unitPriceCurrency: string;
  availableStock: number;
}

/**
 * Anti-Corruption Layer vers le Bounded Context Catalog.
 * Isole le domaine Ordering des détails du modèle Catalog (Product, Sku, Money...).
 */
export interface ProductCatalogPort {
  getSnapshot(productId: string): Promise<ProductSnapshot | null>;
  reserveStock(productId: string, quantity: number): Promise<void>;
  releaseStock(productId: string, quantity: number): Promise<void>;
}
