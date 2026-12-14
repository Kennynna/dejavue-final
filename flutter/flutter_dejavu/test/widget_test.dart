import 'package:flutter_dejavu/features/catalog/domain/product.dart';
import 'package:flutter_dejavu/features/catalog/domain/product_pricing.dart';
import 'package:flutter_test/flutter_test.dart';

Product _product({int price = 1000, int? salePrice}) => Product(
  id: 1,
  name: 'Test',
  brand: 'Brand',
  price: price,
  salePrice: salePrice,
  isNew: false,
  images: const [],
  gender: 'unisex',
  volume: '100',
  rating: 5,
  description: '',
  featured: false,
);

void main() {
  test('sale requires a positive sale price below the price', () {
    expect(_product(salePrice: 890).hasSale, isTrue);
    expect(_product(salePrice: 1000).hasSale, isFalse);
    expect(_product(salePrice: 0).hasSale, isFalse);
    expect(_product(price: 0, salePrice: 1).hasSale, isFalse);
  });

  test('discount percent is floored in integer arithmetic', () {
    expect(_product(salePrice: 890).discountPercent, 11);
    expect(_product(price: 100, salePrice: 89).discountPercent, 11);
    expect(_product(price: 1000, salePrice: 999).discountPercent, 0);
  });

  test('discount tones match the site', () {
    expect(discountTone(0), DiscountTone.neutral);
    expect(discountTone(10), DiscountTone.green);
    expect(discountTone(11), DiscountTone.blue);
    expect(discountTone(21), DiscountTone.red);
  });

  test('rubles are grouped like ru-RU', () {
    expect(formatRubles(12345), '12 345 ₽');
    expect(formatRubles(300), '300 ₽');
  });
}
