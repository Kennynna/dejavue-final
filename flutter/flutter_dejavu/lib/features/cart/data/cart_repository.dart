import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/storage/preferences.dart';
import '../domain/cart_item.dart';

/// Persists the cart on the device (the site uses `localStorage`).
class CartRepository {
  const CartRepository(this._prefs);

  final SharedPreferences _prefs;
  static const _key = 'dejavue-cart-v2';

  List<CartItem> load() {
    final raw = _prefs.getString(_key);
    if (raw == null) return const [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return decoded.map(CartItem.fromJson).whereType<CartItem>().toList(growable: false);
    } on FormatException {
      return const [];
    }
  }

  Future<void> save(List<CartItem> items) async {
    await _prefs.setString(_key, jsonEncode(items.map((item) => item.toJson()).toList()));
  }
}

final cartRepositoryProvider = Provider<CartRepository>((ref) => CartRepository(ref.watch(sharedPreferencesProvider)));
