import 'package:flutter/foundation.dart';

/// Sort orders accepted by `/api/products?sortBy=`.
enum CatalogSort {
  byDefault('default', 'По умолчанию'),
  priceAsc('price-asc', 'Цена ↑'),
  priceDesc('price-desc', 'Цена ↓'),
  rating('rating', 'По рейтингу'),
  name('name', 'По названию');

  const CatalogSort(this.apiValue, this.label);
  final String apiValue;
  final String label;
}

/// Volume buckets (`frontend/src/lib/data.ts`).
enum VolumeFilter {
  all('all', 'Все объемы'),
  upTo30('30', 'до 30мл'),
  upTo50('50', 'до 50мл'),
  upTo75('75', 'до 75мл'),
  from100('100+', '100мл+');

  const VolumeFilter(this.apiValue, this.label);
  final String apiValue;
  final String label;
}

/// Catalog filters, mirrors `CatalogQuery` on the site.
@immutable
class CatalogQuery {
  const CatalogQuery({
    this.genders = const {},
    this.brands = const {},
    this.volume = VolumeFilter.all,
    this.sort = CatalogSort.byDefault,
    this.sale = false,
    this.isNew = false,
    this.search = '',
  });

  final Set<String> genders;
  final Set<String> brands;
  final VolumeFilter volume;
  final CatalogSort sort;
  final bool sale;
  final bool isNew;
  final String search;

  /// Number of active filters (sort is not a filter).
  int get activeCount =>
      genders.length +
      brands.length +
      (volume == VolumeFilter.all ? 0 : 1) +
      (sale ? 1 : 0) +
      (isNew ? 1 : 0) +
      (search.isEmpty ? 0 : 1);

  CatalogQuery copyWith({
    Set<String>? genders,
    Set<String>? brands,
    VolumeFilter? volume,
    CatalogSort? sort,
    bool? sale,
    bool? isNew,
    String? search,
  }) {
    return CatalogQuery(
      genders: genders ?? this.genders,
      brands: brands ?? this.brands,
      volume: volume ?? this.volume,
      sort: sort ?? this.sort,
      sale: sale ?? this.sale,
      isNew: isNew ?? this.isNew,
      search: search ?? this.search,
    );
  }

  /// Query string for `/api/products` (without page params).
  Map<String, List<String>> toParams() => {
    if (genders.isNotEmpty) 'genders': genders.toList(),
    if (brands.isNotEmpty) 'brands': brands.toList(),
    if (volume != VolumeFilter.all) 'volume': [volume.apiValue],
    if (sort != CatalogSort.byDefault) 'sortBy': [sort.apiValue],
    if (sale) 'sale': const ['true'],
    if (isNew) 'new': const ['true'],
    if (search.isNotEmpty) 'search': [search],
  };

  @override
  bool operator ==(Object other) =>
      other is CatalogQuery &&
      setEquals(other.genders, genders) &&
      setEquals(other.brands, brands) &&
      other.volume == volume &&
      other.sort == sort &&
      other.sale == sale &&
      other.isNew == isNew &&
      other.search == search;

  @override
  int get hashCode =>
      Object.hash(Object.hashAllUnordered(genders), Object.hashAllUnordered(brands), volume, sort, sale, isNew, search);
}

/// One page of `/api/products`.
@immutable
class ProductsPage<T> {
  const ProductsPage({required this.items, required this.page, required this.pageCount, required this.total});

  final List<T> items;
  final int page;
  final int pageCount;
  final int total;

  bool get hasMore => page < pageCount;
}
