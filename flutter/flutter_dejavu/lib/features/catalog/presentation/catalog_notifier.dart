import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/result.dart';
import '../data/product_repository.dart';
import '../domain/catalog_query.dart';
import '../domain/product.dart';

/// Everything the catalog screen renders.
@immutable
class CatalogState {
  const CatalogState({
    this.query = const CatalogQuery(),
    this.items = const [],
    this.page = 0,
    this.pageCount = 1,
    this.total = 0,
    this.isLoading = true,
    this.isLoadingMore = false,
    this.failure,
  });

  final CatalogQuery query;
  final List<Product> items;
  final int page;
  final int pageCount;
  final int total;

  /// First page of the current query is in flight.
  final bool isLoading;
  final bool isLoadingMore;
  final ApiFailure? failure;

  bool get hasMore => page < pageCount;

  CatalogState copyWith({
    CatalogQuery? query,
    List<Product>? items,
    int? page,
    int? pageCount,
    int? total,
    bool? isLoading,
    bool? isLoadingMore,
    ApiFailure? Function()? failure,
  }) {
    return CatalogState(
      query: query ?? this.query,
      items: items ?? this.items,
      page: page ?? this.page,
      pageCount: pageCount ?? this.pageCount,
      total: total ?? this.total,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      failure: failure == null ? this.failure : failure(),
    );
  }
}

/// Catalog ViewModel: query changes reload page 1, scrolling appends pages.
class CatalogNotifier extends Notifier<CatalogState> {
  static const pageSize = 16;
  int _generation = 0;

  @override
  CatalogState build() => const CatalogState();

  Future<void> setQuery(CatalogQuery query) async {
    if (query == state.query && !state.isLoading && state.failure == null && state.page > 0) return;
    final generation = ++_generation;
    // Keep the previous items on screen until the new first page arrives.
    state = state.copyWith(query: query, isLoading: true, isLoadingMore: false, failure: () => null);
    final result = await ref.read(productRepositoryProvider).page(1, pageSize, query);
    if (generation != _generation) return; // a newer query won
    state = switch (result) {
      Ok(:final value) => state.copyWith(
        items: value.items,
        page: value.page,
        pageCount: value.pageCount,
        total: value.total,
        isLoading: false,
      ),
      Err(:final failure) => state.copyWith(items: const [], page: 0, isLoading: false, failure: () => failure),
    };
  }

  Future<void> retry() async {
    state = state.copyWith(page: 0);
    await setQuery(state.query);
  }

  Future<void> loadMore() async {
    if (state.isLoading || state.isLoadingMore || !state.hasMore || state.failure != null) return;
    final generation = _generation;
    state = state.copyWith(isLoadingMore: true);
    final result = await ref.read(productRepositoryProvider).page(state.page + 1, pageSize, state.query);
    if (generation != _generation) return;
    state = switch (result) {
      Ok(:final value) => state.copyWith(
        items: [...state.items, ...value.items],
        page: value.page,
        pageCount: value.pageCount,
        total: value.total,
        isLoadingMore: false,
      ),
      // Keep what is shown; the next scroll retries.
      Err() => state.copyWith(isLoadingMore: false),
    };
  }

  Future<void> update(CatalogQuery Function(CatalogQuery query) change) => setQuery(change(state.query));
}

final catalogProvider = NotifierProvider.autoDispose<CatalogNotifier, CatalogState>(CatalogNotifier.new);

/// Builds the initial query from route parameters
/// (`/catalog?sale=true`, `/catalog?gender=female`).
CatalogQuery catalogQueryFromParams(Map<String, String> params) {
  final gender = params['gender'];
  return CatalogQuery(
    sale: params['sale'] == 'true',
    isNew: params['new'] == 'true',
    genders: gender == null ? const {} : {gender},
  );
}
