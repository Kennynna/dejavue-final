// This module has no server/framework dependencies and is compiled by both builds.
export { hasSale, getFinalPrice, getSavings, getDiscountPercent, getSaleValidationError, getPercentageSalePrice } from '../../../backend/src/domain/product-pricing';

export function getDiscountTone(percent: number): 'neutral' | 'green' | 'blue' | 'red' {
  if (percent <= 0) return 'neutral';
  return percent <= 10 ? 'green' : percent <= 20 ? 'blue' : 'red';
}
