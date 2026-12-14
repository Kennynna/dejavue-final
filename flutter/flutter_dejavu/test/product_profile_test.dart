import 'dart:convert';

import 'package:flutter_dejavu/features/cart/domain/cart_item.dart';
import 'package:flutter_dejavu/features/catalog/domain/product.dart';
import 'package:flutter_dejavu/features/product/domain/product_details.dart';
import 'package:flutter_test/flutter_test.dart';

Map<String, Object?> _json() => {
  'id': 1,
  'name': 'Guidance',
  'brand': 'Amouage',
  'price': 10000,
  'salePrice': 8500,
  'isNew': true,
  'images': <String>[],
  'gender': 'unisex',
  'volume': '100',
  'rating': 5,
  'description': '',
  'featured': true,
  'notes': {
    'top': ['Лайм'],
    'heart': ['Ирис'],
    'base': ['Кедр'],
  },
  'longevity': 'medium',
};

void main() {
  test('reads the API profile instead of deriving mock notes from the id', () {
    final product = Product.fromJson(jsonDecode(jsonEncode(_json())))!;
    expect(product.details!.notes.top, ['Лайм']);
    expect(product.details!.notes.heart, ['Ирис']);
    expect(product.details!.notes.base, ['Кедр']);
    expect(product.details!.longevity, Longevity.medium);
  });

  test('profile survives product and basket JSON round trips', () {
    final product = Product.fromJson(_json())!;
    final restored = Product.fromJson(
      jsonDecode(jsonEncode(product.toJson())),
    )!;
    expect(restored, product);
    expect(restored.hashCode, product.hashCode);
    final item = CartItem(product: product, quantity: 2);
    expect(CartItem.fromJson(jsonDecode(jsonEncode(item.toJson()))), item);
  });

  test('a profile-only edit changes product equality', () {
    final product = Product.fromJson(_json())!;
    final changed = _json()..['longevity'] = 'high';
    expect(Product.fromJson(changed), isNot(product));
    final changedNotes = _json()
      ..['notes'] = {
        'top': ['Бергамот'],
        'heart': ['Роза'],
        'base': ['Амбра'],
      };
    expect(Product.fromJson(changedNotes), isNot(product));
  });

  test('older cached baskets remain usable without fabricated notes', () {
    final old = _json()
      ..remove('notes')
      ..remove('longevity');
    final item = CartItem.fromJson({'perfume': old, 'quantity': 2})!;
    expect(item.product.details, isNull);
    expect(item.product.name, 'Guidance');
    expect(item.lineTotal, 17000);
  });

  test('incomplete or invalid profiles do not break product parsing', () {
    for (final notes in [
      null,
      <String>[],
      {
        'top': ['Лайм'],
      },
      {
        'top': [12],
        'heart': ['Роза'],
        'base': ['Мускус'],
      },
    ]) {
      final json = _json()..['notes'] = notes;
      expect(Product.fromJson(json)!.details, isNull);
    }
    expect(
      Product.fromJson(_json()..['longevity'] = 'unknown')!.details,
      isNull,
    );
  });
}
