import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/failure_view.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../domain/catalog_query.dart';
import '../domain/product.dart';
import 'catalog_notifier.dart';
import 'filters_sheet.dart';
import 'product_card.dart';

/// Catalog tab: search, quick filter chips, 2-column grid with paging.
class CatalogScreen extends ConsumerStatefulWidget {
  const CatalogScreen({required this.initialQuery, super.key});

  final CatalogQuery initialQuery;

  @override
  ConsumerState<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends ConsumerState<CatalogScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(catalogProvider.notifier).setQuery(widget.initialQuery));
  }

  @override
  void didUpdateWidget(CatalogScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialQuery != widget.initialQuery) {
      unawaited(ref.read(catalogProvider.notifier).setQuery(widget.initialQuery));
    }
  }

  bool _onScroll(ScrollNotification notification) {
    if (notification.metrics.extentAfter < 900) unawaited(ref.read(catalogProvider.notifier).loadMore());
    return false;
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(catalogProvider);
    final bottom = MediaQuery.paddingOf(context).bottom + 24;
    return NotificationListener<ScrollNotification>(
      onNotification: _onScroll,
      child: CustomScrollView(
        slivers: [
          const LargeTitleBar(title: 'Каталог'),
          SliverPersistentHeader(pinned: true, delegate: _ToolbarDelegate(query: state.query)),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
              child: Text(
                state.isLoading
                    ? 'Загрузка…'
                    : state.failure != null
                    ? ' '
                    : 'Найдено ароматов: ${state.total}',
                style: StoreText.ui(size: 13, color: StoreColors.textSecondary),
              ),
            ),
          ),
          ..._content(state),
          SliverPadding(
            padding: EdgeInsets.only(bottom: bottom),
            sliver: SliverToBoxAdapter(
              child: state.isLoadingMore
                  ? const Padding(padding: EdgeInsets.all(20), child: CupertinoActivityIndicator())
                  : const SizedBox.shrink(),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _content(CatalogState state) {
    final notifier = ref.read(catalogProvider.notifier);
    if (state.failure != null) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: FailureView(error: state.failure, title: 'Не удалось загрузить каталог', onRetry: notifier.retry),
        ),
      ];
    }
    if (state.isLoading && state.items.isEmpty) {
      return [_ProductGrid(count: 6, builder: (_) => const ProductCardSkeleton())];
    }
    if (state.items.isEmpty) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: StateMessage(
            icon: CupertinoIcons.search,
            title: 'Ничего не найдено',
            message: 'Попробуйте изменить фильтры или поисковый запрос.',
            actionLabel: 'Сбросить фильтры',
            onAction: () => notifier.setQuery(const CatalogQuery()),
          ),
        ),
      ];
    }
    final items = state.items;
    return [
      SliverOpacity(
        opacity: state.isLoading ? 0.5 : 1,
        sliver: _ProductGrid(
          count: items.length,
          builder: (i) => ProductCard(product: items[i]),
        ),
      ),
    ];
  }
}

class _ProductGrid extends StatelessWidget {
  const _ProductGrid({required this.count, required this.builder});

  final int count;
  final Widget Function(int index) builder;

  static const _gap = 12.0;

  @override
  Widget build(BuildContext context) {
    return SliverPadding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      sliver: SliverLayoutBuilder(
        builder: (context, constraints) {
          final cardWidth = (constraints.crossAxisExtent - _gap) / 2;
          return SliverGrid(
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: _gap,
              mainAxisSpacing: _gap,
              mainAxisExtent: productCardExtent(context, cardWidth),
            ),
            delegate: SliverChildBuilderDelegate((context, index) => builder(index), childCount: count),
          );
        },
      ),
    );
  }
}

/// Pinned search field + horizontally scrolling filter chips.
class _ToolbarDelegate extends SliverPersistentHeaderDelegate {
  const _ToolbarDelegate({required this.query});

  final CatalogQuery query;

  static const _height = 104.0;

  @override
  double get minExtent => _height;

  @override
  double get maxExtent => _height;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    return ColoredBox(
      color: const Color(0xF2F6F1EA),
      child: Column(
        children: [
          const Padding(padding: EdgeInsets.fromLTRB(16, 4, 16, 10), child: _SearchField()),
          SizedBox(height: 34, child: _FilterChips(query: query)),
          const SizedBox(height: 10),
          if (overlapsContent || shrinkOffset > 0)
            const Divider(height: 0.5, thickness: 0.5, color: StoreColors.separator),
        ],
      ),
    );
  }

  @override
  bool shouldRebuild(_ToolbarDelegate oldDelegate) => oldDelegate.query != query;
}

class _SearchField extends ConsumerStatefulWidget {
  const _SearchField();

  @override
  ConsumerState<_SearchField> createState() => _SearchFieldState();
}

class _SearchFieldState extends ConsumerState<_SearchField> {
  late final _controller = TextEditingController(text: ref.read(catalogProvider).query.search);
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _onChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      unawaited(ref.read(catalogProvider.notifier).update((q) => q.copyWith(search: value.trim())));
    });
  }

  @override
  Widget build(BuildContext context) {
    // Keep the field in sync when filters are reset elsewhere.
    ref.listen(catalogProvider.select((s) => s.query.search), (_, search) {
      if (search != _controller.text.trim()) _controller.text = search;
    });
    return CupertinoSearchTextField(
      controller: _controller,
      placeholder: 'Бренд или аромат',
      backgroundColor: StoreColors.fill,
      onChanged: _onChanged,
      onSubmitted: _onChanged,
    );
  }
}

class _FilterChips extends ConsumerWidget {
  const _FilterChips({required this.query});

  final CatalogQuery query;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifier = ref.read(catalogProvider.notifier);
    void toggleGender(String gender) => notifier.update((q) {
      final next = {...q.genders};
      if (!next.remove(gender)) next.add(gender);
      return q.copyWith(genders: next);
    });
    final filterCount = query.activeCount - (query.search.isEmpty ? 0 : 1);
    return ListView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      children: [
        StoreChip(
          label: filterCount == 0 ? 'Фильтры' : 'Фильтры · $filterCount',
          icon: CupertinoIcons.slider_horizontal_3,
          selected: filterCount > 0,
          onTap: () => showFiltersSheet(context),
        ),
        const SizedBox(width: 8),
        StoreChip(
          label: query.sort == CatalogSort.byDefault ? 'Сортировка' : query.sort.label,
          icon: CupertinoIcons.arrow_up_arrow_down,
          onTap: () => showSortSheet(context, ref),
        ),
        const SizedBox(width: 8),
        StoreChip(
          label: 'Акции',
          selected: query.sale,
          onTap: () => notifier.update((q) => q.copyWith(sale: !q.sale)),
        ),
        const SizedBox(width: 8),
        StoreChip(
          label: 'Новинки',
          selected: query.isNew,
          onTap: () => notifier.update((q) => q.copyWith(isNew: !q.isNew)),
        ),
        for (final entry in genderLabels.entries) ...[
          const SizedBox(width: 8),
          StoreChip(
            label: entry.value,
            selected: query.genders.contains(entry.key),
            onTap: () => toggleGender(entry.key),
          ),
        ],
      ],
    );
  }
}
