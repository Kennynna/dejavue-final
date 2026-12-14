import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/network/result.dart';
import '../domain/catalog_query.dart';
import '../domain/product.dart';

/// Read access to the public catalog API.
class ProductRepository {
  const ProductRepository(this._api);

  final ApiClient _api;

  Future<Result<ProductsPage<Product>>> page(
    int page,
    int pageSize, [
    CatalogQuery query = const CatalogQuery(),
  ]) async {
    final result = await _api.getJson('/products', {
      'page': ['$page'],
      'pageSize': ['$pageSize'],
      ...query.toParams(),
    });
    return _mapPage(result);
  }

  /// `/products/featured` — up to 6 hand-picked perfumes.
  Future<Result<List<Product>>> featured() async => _mapList(await _api.getJson('/products/featured'));

  /// `/products/sale` — random selection of up to 6 discounted perfumes.
  Future<Result<List<Product>>> sale() async => _mapList(await _api.getJson('/products/sale'));

  /// First 6 new arrivals.
  Future<Result<List<Product>>> newArrivals() async => switch (await page(1, 6, const CatalogQuery(isNew: true))) {
    Ok(:final value) => Ok(value.items),
    Err(:final failure) => Err(failure),
  };

  Future<Result<List<String>>> brands() async {
    final result = await _api.getJson('/products/brands');
    return switch (result) {
      Ok(:final value) when value is Map<String, Object?> && value['data'] is List => Ok(
        (value['data']! as List).whereType<String>().toList(growable: false),
      ),
      Ok() => const Err(ParseFailure()),
      Err(:final failure) => Err(failure),
    };
  }

  Future<Result<Product>> byId(int id) async {
    final result = await _api.getJson('/products/$id');
    return switch (result) {
      Ok(:final value) => switch (Product.fromJson(value)) {
        final Product product => Ok(product),
        null => const Err(ParseFailure()),
      },
      Err(:final failure) => Err(failure),
    };
  }

  Result<List<Product>> _mapList(Result<Object?> result) => switch (_mapPage(result)) {
    Ok(:final value) => Ok(value.items),
    Err(:final failure) => Err(failure),
  };

  Result<ProductsPage<Product>> _mapPage(Result<Object?> result) {
    switch (result) {
      case Err(:final failure):
        return Err(failure);
      case Ok(:final value):
        if (value is! Map<String, Object?> || value['data'] is! List) return const Err(ParseFailure());
        final items = (value['data']! as List).map(Product.fromJson).whereType<Product>().toList(growable: false);
        final pagination = (value['meta'] as Map<String, Object?>?)?['pagination'] as Map<String, Object?>?;
        int read(String key, int fallback) => (pagination?[key] as num?)?.toInt() ?? fallback;
        return Ok(
          ProductsPage(
            items: items,
            page: read('page', 1),
            pageCount: read('pageCount', 1),
            total: read('total', items.length),
          ),
        );
    }
  }
}

final productRepositoryProvider = Provider<ProductRepository>((ref) => ProductRepository(ref.watch(apiClientProvider)));

/// Home collections.
enum HomeCollection { sale, newArrivals, featured }

final homeCollectionProvider = FutureProvider.family<List<Product>, HomeCollection>((ref, collection) async {
  final repository = ref.watch(productRepositoryProvider);
  final result = switch (collection) {
    HomeCollection.sale => await repository.sale(),
    HomeCollection.newArrivals => await repository.newArrivals(),
    HomeCollection.featured => await repository.featured(),
  };
  return result.unwrap();
});

final brandsProvider = FutureProvider<List<String>>((ref) async {
  return (await ref.watch(productRepositoryProvider).brands()).unwrap();
});

final productByIdProvider = FutureProvider.autoDispose.family<Product, int>((ref, id) async {
  return (await ref.watch(productRepositoryProvider).byId(id)).unwrap();
});
