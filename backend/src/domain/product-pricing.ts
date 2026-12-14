/** Pure domain functions shared by the API and storefront. Amounts are whole rubles. */
export interface ProductPricing {
  price: number;
  salePrice?: number | null;
}

/** A percentage replaces the existing sale and always uses the original price.
 * Whole rubles are rounded down; null means that no positive sale is possible. */
export function getPercentageSalePrice(price: number, percent: number): number | null {
  if (!Number.isSafeInteger(price) || price < 1 || price > 2147483647
    || !Number.isInteger(percent) || percent < 1 || percent > 99) return null;
  const result = Number(BigInt(price) * BigInt(100 - percent) / 100n);
  return result > 0 && result < price ? result : null;
}

export function hasSale(product: ProductPricing): boolean {
  return Number.isSafeInteger(product.price) && product.price > 0
    && typeof product.salePrice === 'number' && Number.isSafeInteger(product.salePrice)
    && product.salePrice > 0 && product.salePrice < product.price;
}

export function getFinalPrice(product: ProductPricing): number {
  return hasSale(product) ? product.salePrice! : product.price;
}

export function getSavings(product: ProductPricing): number {
  return hasSale(product) ? product.price - product.salePrice! : 0;
}

export function getDiscountPercent(product: ProductPricing): number {
  if (!hasSale(product)) return 0;
  // Integer arithmetic avoids e.g. (1 - 0.89) * 100 rounding down to 10.
  // BigInt also keeps this exact for any safe integer price.
  return Number(BigInt(getSavings(product)) * 100n / BigInt(product.price));
}

export function getSaleValidationError(product: ProductPricing): string | null {
  if (!Number.isSafeInteger(product.price) || product.price < 0 || product.price > 2147483647) {
    return 'Основная цена должна быть целым числом рублей от 0 до 2 147 483 647.';
  }
  if (product.salePrice == null) return null;
  if (!Number.isSafeInteger(product.salePrice) || product.salePrice <= 0) {
    return 'Новая цена должна быть положительным целым числом рублей.';
  }
  if (product.salePrice >= product.price) return 'Новая цена должна быть строго меньше основной.';
  return null;
}
