import 'package:flutter/cupertino.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/result.dart';
import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../catalog/data/product_repository.dart';
import '../../catalog/presentation/product_card.dart';

/// Wine card at the top of the home tab.
class HeroCard extends StatelessWidget {
  const HeroCard({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(22, 24, 22, 22),
      decoration: BoxDecoration(gradient: StoreColors.heroGradient, borderRadius: BorderRadius.circular(24)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('ОРИГИНАЛЬНЫЕ АРОМАТЫ', style: StoreText.caption(color: StoreColors.gold)),
          const SizedBox(height: 10),
          Text.rich(
            TextSpan(
              children: [
                const TextSpan(text: 'Каждый аромат\n'),
                TextSpan(
                  text: 'рассказывает историю',
                  style: StoreText.display(
                    size: 32,
                    color: StoreColors.goldLight,
                    weight: FontWeight.w500,
                  ).copyWith(fontStyle: FontStyle.italic),
                ),
              ],
            ),
            style: StoreText.display(size: 32, color: StoreColors.onWine),
          ),
          const SizedBox(height: 10),
          Text(
            'Найдите тот, который станет вашим. Теперь и в Грозном.',
            style: StoreText.ui(size: 15, color: StoreColors.onWine.withValues(alpha: 0.75), height: 1.35),
          ),
          const SizedBox(height: 20),
          Pressable(
            onTap: () => context.go('/catalog'),
            child: Container(
              height: 46,
              padding: const EdgeInsets.symmetric(horizontal: 20),
              decoration: BoxDecoration(color: StoreColors.goldLight, borderRadius: BorderRadius.circular(23)),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Смотреть коллекцию',
                    style: StoreText.ui(size: 15, weight: FontWeight.w600, color: StoreColors.wineDark),
                  ),
                  const SizedBox(width: 8),
                  const Icon(CupertinoIcons.arrow_right, size: 16, color: StoreColors.wineDark),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Three quick links into the catalog filtered by gender.
class CategoryStrip extends StatelessWidget {
  const CategoryStrip({super.key});

  static const _items = [
    ('female', 'Для неё', CupertinoIcons.sparkles),
    ('male', 'Для него', CupertinoIcons.flame),
    ('unisex', 'Унисекс', CupertinoIcons.circle_grid_hex),
  ];

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Row(
        children: [
          for (final (i, (gender, label, icon)) in _items.indexed) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              child: Pressable(
                onTap: () => context.go('/catalog?gender=$gender'),
                child: Container(
                  height: 78,
                  decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(16)),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(icon, size: 22, color: StoreColors.wine),
                      const SizedBox(height: 6),
                      Text(label, style: StoreText.ui(size: 13, weight: FontWeight.w600)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Horizontally scrolling row of product cards with a "Все" link.
class ProductShelf extends ConsumerWidget {
  const ProductShelf({required this.collection, required this.title, required this.link, super.key});

  final HomeCollection collection;
  final String title;
  final String link;

  static const _cardWidth = 168.0;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final products = ref.watch(homeCollectionProvider(collection));
    // A promo shelf with nothing in it is hidden, like on the site; when it
    // failed, only the main shelf shows the error.
    final isPromo = collection != HomeCollection.featured;
    if (isPromo && ((products.value?.isEmpty ?? false) || (products.hasError && !products.hasValue))) {
      return const SizedBox.shrink();
    }
    final height = productCardExtent(context, _cardWidth);
    return Padding(
      padding: const EdgeInsets.only(top: 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 8, 10),
            child: Row(
              children: [
                Expanded(
                  child: Text(title, style: StoreText.display(size: 26, weight: FontWeight.w700)),
                ),
                CupertinoButton(
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  minimumSize: const Size(44, 32),
                  onPressed: () => context.go(link),
                  child: Row(
                    children: [
                      Text('Все', style: StoreText.ui(size: 15, color: StoreColors.wine)),
                      const Icon(CupertinoIcons.chevron_forward, size: 15, color: StoreColors.wine),
                    ],
                  ),
                ),
              ],
            ),
          ),
          SizedBox(
            height: height + 24,
            child: products.when(
              data: (items) => _ShelfList(
                count: items.length,
                builder: (index) => ProductCard(product: items[index]),
              ),
              loading: () => _ShelfList(count: 3, builder: (_) => const ProductCardSkeleton()),
              error: (error, _) =>
                  _ShelfError(error: error, onRetry: () => ref.invalidate(homeCollectionProvider(collection))),
            ),
          ),
        ],
      ),
    );
  }
}

class _ShelfList extends StatelessWidget {
  const _ShelfList({required this.count, required this.builder});

  final int count;
  final Widget Function(int index) builder;

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      scrollDirection: Axis.horizontal,
      clipBehavior: Clip.none,
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      itemCount: count,
      separatorBuilder: (_, _) => const SizedBox(width: 12),
      itemBuilder: (context, index) => SizedBox(width: ProductShelf._cardWidth, child: builder(index)),
    );
  }
}

/// Compact error card that fits the shelf's height.
class _ShelfError extends StatelessWidget {
  const _ShelfError({required this.error, required this.onRetry});

  final Object error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final offline = error is NetworkFailure;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
      child: DecoratedBox(
        decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(18)),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                offline ? CupertinoIcons.wifi_slash : CupertinoIcons.exclamationmark_circle,
                size: 34,
                color: StoreColors.textTertiary,
              ),
              const SizedBox(height: 10),
              Text(
                offline ? 'Нет подключения к интернету' : 'Не удалось загрузить',
                style: StoreText.ui(size: 16, weight: FontWeight.w600),
              ),
              const SizedBox(height: 14),
              PillButton(label: 'Повторить', onPressed: onRetry, height: 38, secondary: true),
            ],
          ),
        ),
      ),
    );
  }
}
