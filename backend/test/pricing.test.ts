import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDiscountPercent, getFinalPrice, getSavings, getSaleValidationError, hasSale } from '../src/domain/product-pricing';
import { getDiscountTone } from '../../frontend/src/lib/productPricing';

test('whole-ruble pricing, discount boundaries and exact floor rounding', () => {
  for (const [price, salePrice, percent, tone] of [
    [10000, 9000, 10, 'green'], [10000, 8900, 11, 'blue'],
    [10000, 8000, 20, 'blue'], [10000, 7900, 21, 'red'],
    [10000, 8500, 15, 'blue'], [9999, 8900, 10, 'green'],
    [10000, 9999, 0, 'neutral'], [2147483647, 1, 99, 'red'],
  ] as const) {
    const product = { price, salePrice };
    assert.equal(hasSale(product), true);
    assert.equal(getDiscountPercent(product), percent);
    assert.equal(getDiscountTone(percent), tone);
    assert.equal(getFinalPrice(product), salePrice);
    assert.equal(getSavings(product), price - salePrice);
    assert.equal(getSaleValidationError(product), null);
  }
});

test('missing or invalid sales never alter the final price or produce a discount', () => {
  for (const salePrice of [undefined, null, 0, -1, 10000, 12000, NaN, Infinity, 8500.5]) {
    const product = { price: 10000, salePrice };
    assert.equal(hasSale(product), false);
    assert.equal(getFinalPrice(product), 10000);
    assert.equal(getDiscountPercent(product), 0);
    assert.equal(getSavings(product), 0);
    assert.equal(getSaleValidationError(product) === null, salePrice == null);
  }
  assert.equal(hasSale({ price: 0, salePrice: 1 }), false);
  assert.equal(getFinalPrice({ price: 0, salePrice: null }), 0);
  assert.notEqual(getSaleValidationError({ price: 8000, salePrice: 8500 }), null);
});
