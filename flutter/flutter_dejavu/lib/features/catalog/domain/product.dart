import 'package:flutter/foundation.dart';
import '../../product/domain/product_details.dart';

/// A perfume as returned by `GET /api/products` (mirrors `IProduct`).
@immutable
class Product {
  const Product({
    required this.id,
    required this.name,
    required this.brand,
    required this.price,
    required this.salePrice,
    required this.isNew,
    required this.images,
    required this.gender,
    required this.volume,
    required this.rating,
    required this.description,
    required this.featured,
    this.details,
  });

  final int id;
  final String name;
  final String brand;

  /// Original price in whole rubles.
  final int price;

  /// Discounted price in whole rubles, `null` without a sale.
  final int? salePrice;
  final bool isNew;
  final List<String> images;

  /// `male`, `female` or `unisex`.
  final String gender;

  /// Millilitres as text, e.g. `"100"`.
  final String volume;
  final double rating;
  final String description;
  final bool featured;

  /// Complete server profile; null only for older cached products or invalid data.
  final ProductDetails? details;

  /// Lenient parser: unknown or missing fields fall back like `normalizePerfume`.
  static Product? fromJson(Object? json) {
    if (json is! Map<String, Object?>) return null;
    final id = _int(json['id']);
    if (id == null) return null;
    final images = json['images'];
    return Product(
      id: id,
      name: _string(json['name']),
      brand: _string(json['brand']),
      price: _int(json['price']) ?? 0,
      salePrice: _int(json['salePrice']),
      isNew: json['isNew'] == true,
      images: images is List
          ? images.whereType<String>().toList(growable: false)
          : const [],
      gender: json['gender'] is String ? json['gender']! as String : 'unisex',
      volume: json['volume']?.toString() ?? '',
      rating: (json['rating'] is num) ? (json['rating']! as num).toDouble() : 0,
      description: _string(json['description']),
      featured: json['featured'] == true,
      details: productDetailsFromJson(json['notes'], json['longevity']),
    );
  }

  Map<String, Object?> toJson() {
    final profile = details;
    return {
      'id': id,
      'name': name,
      'brand': brand,
      'price': price,
      'salePrice': salePrice,
      'isNew': isNew,
      'images': images,
      'gender': gender,
      'volume': volume,
      'rating': rating,
      'description': description,
      'featured': featured,
      'notes': profile == null
          ? null
          : {
              'top': profile.notes.top,
              'heart': profile.notes.heart,
              'base': profile.notes.base,
            },
      'longevity': profile?.longevity.name,
    };
  }

  static String _string(Object? v) => v is String ? v : '';
  static int? _int(Object? v) =>
      v is int ? v : (v is num && v == v.roundToDouble() ? v.toInt() : null);
  static bool _sameDetails(ProductDetails? a, ProductDetails? b) {
    if (identical(a, b)) return true;
    return a != null &&
        b != null &&
        a.longevity == b.longevity &&
        listEquals(a.notes.top, b.notes.top) &&
        listEquals(a.notes.heart, b.notes.heart) &&
        listEquals(a.notes.base, b.notes.base);
  }

  @override
  bool operator ==(Object other) =>
      other is Product &&
      other.id == id &&
      other.name == name &&
      other.brand == brand &&
      other.price == price &&
      other.salePrice == salePrice &&
      other.isNew == isNew &&
      listEquals(other.images, images) &&
      other.gender == gender &&
      other.volume == volume &&
      other.rating == rating &&
      other.description == description &&
      other.featured == featured &&
      _sameDetails(other.details, details);

  @override
  int get hashCode => Object.hash(
    id,
    name,
    brand,
    price,
    salePrice,
    isNew,
    Object.hashAll(images),
    gender,
    volume,
    rating,
    description,
    featured,
    details?.longevity,
    Object.hashAll(details?.notes.top ?? const <String>[]),
    Object.hashAll(details?.notes.heart ?? const <String>[]),
    Object.hashAll(details?.notes.base ?? const <String>[]),
  );
}

/// Russian labels for [Product.gender].
const genderLabels = <String, String>{
  'male': 'Мужской',
  'female': 'Женский',
  'unisex': 'Унисекс',
};

String genderLabel(String gender) => genderLabels[gender] ?? gender;
