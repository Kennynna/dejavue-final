import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/result.dart';
import '../../catalog/data/product_repository.dart';
import '../../catalog/domain/product.dart';
import '../data/cart_repository.dart';
import '../domain/cart_item.dart';

/// Owns the cart. Every change is persisted before the state is republished.
class CartNotifier extends Notifier<List<CartItem>> {
  @override
  List<CartItem> build() => ref.watch(cartRepositoryProvider).load();

  int quantityOf(int productId) => state.where((item) => item.product.id == productId).firstOrNull?.quantity ?? 0;

  Future<void> add(Product product) async {
    final existing = quantityOf(product.id);
    await _commit(
      existing == 0
          ? [...state, CartItem(product: product, quantity: 1)]
          : [
              for (final item in state)
                item.product.id == product.id ? CartItem(product: product, quantity: item.quantity + 1) : item,
            ],
    );
  }

  Future<void> setQuantity(int productId, int quantity) async {
    if (quantity < 1) return remove(productId);
    await _commit([for (final item in state) item.product.id == productId ? item.copyWith(quantity: quantity) : item]);
  }

  Future<void> remove(int productId) async =>
      _commit(state.where((item) => item.product.id != productId).toList(growable: false));

  Future<void> clear() async => _commit(const []);

  /// Re-reads current prices from the API (`/products/:id` per item).
  Future<ApiFailure?> refreshPrices() async {
    final repository = ref.read(productRepositoryProvider);
    final results = await Future.wait(state.map((item) => repository.byId(item.product.id)));
    final fresh = {
      for (final result in results)
        if (result case Ok(:final value)) value.id: value,
    };
    await _commit([for (final item in state) item.copyWith(product: fresh[item.product.id] ?? item.product)]);
    for (final result in results) {
      if (result case Err(:final failure)) return failure;
    }
    return null;
  }

  Future<void> _commit(List<CartItem> next) async {
    await ref.read(cartRepositoryProvider).save(next);
    state = next;
  }
}

final cartProvider = NotifierProvider<CartNotifier, List<CartItem>>(CartNotifier.new);

/// Number of bottles in the cart (navbar badge).
final cartCountProvider = Provider<int>((ref) => ref.watch(cartProvider).fold(0, (sum, item) => sum + item.quantity));

/// Quantity of one product in the cart (card stepper).
final cartQuantityProvider = Provider.family<int, int>(
  (ref, productId) => ref.watch(
    cartProvider.select((items) => items.where((item) => item.product.id == productId).firstOrNull?.quantity ?? 0),
  ),
);

/// Sum of line totals in rubles.
final cartSubtotalProvider = Provider<int>(
  (ref) => ref.watch(cartProvider).fold(0, (sum, item) => sum + item.lineTotal),
);
