import 'package:flutter/foundation.dart';

import '../../catalog/domain/product.dart';
import '../../catalog/domain/product_pricing.dart';

/// A perfume in the cart with its quantity.
@immutable
class CartItem {
  const CartItem({required this.product, required this.quantity});

  final Product product;
  final int quantity;

  int get lineTotal => product.finalPrice * quantity;

  CartItem copyWith({Product? product, int? quantity}) =>
      CartItem(product: product ?? this.product, quantity: quantity ?? this.quantity);

  Map<String, Object?> toJson() => {'perfume': product.toJson(), 'quantity': quantity};

  static CartItem? fromJson(Object? json) {
    if (json is! Map<String, Object?>) return null;
    final product = Product.fromJson(json['perfume']);
    final quantity = json['quantity'];
    if (product == null || quantity is! int || quantity < 1) return null;
    return CartItem(product: product, quantity: quantity);
  }

  @override
  bool operator ==(Object other) => other is CartItem && other.product == product && other.quantity == quantity;

  @override
  int get hashCode => Object.hash(product, quantity);
}

/// Courier delivery in Grozny (`COURIER_DELIVERY_FEE`).
const courierDeliveryFeeRubles = 300;
