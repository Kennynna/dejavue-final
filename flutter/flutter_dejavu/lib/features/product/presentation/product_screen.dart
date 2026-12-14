import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/failure_view.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../../core/widgets/shimmer.dart';
import '../../cart/presentation/cart_notifier.dart';
import '../../catalog/data/product_repository.dart';
import '../../catalog/domain/product.dart';
import '../../catalog/domain/product_pricing.dart';
import '../../catalog/presentation/product_badges.dart';
import 'product_gallery.dart';
import 'product_info.dart';

/// Product page: gallery, title and price, details, sticky buy bar.
class ProductScreen extends ConsumerWidget {
  const ProductScreen({required this.productId, super.key});

  final int? productId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final id = productId;
    if (id == null) return const _Message(title: 'Аромат не найден');
    return ref
        .watch(productByIdProvider(id))
        .when(
          data: (product) => _ProductView(product: product),
          loading: () => const _ProductSkeleton(),
          error: (error, _) => _Message(
            title: 'Не удалось загрузить аромат',
            error: error,
            onRetry: () => ref.invalidate(productByIdProvider(id)),
          ),
        );
  }
}

class _ProductView extends StatelessWidget {
  const _ProductView({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    final details = product.details;
    return Scaffold(
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              SliverToBoxAdapter(child: ProductGallery(product: product)),
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                sliver: SliverList(
                  delegate: SliverChildListDelegate.fixed([
                    _Header(product: product),
                    const SizedBox(height: 24),
                    if (product.description.isNotEmpty) ...[
                      GroupedSection(
                        header: 'Описание',
                        children: [
                          Padding(
                            padding: const EdgeInsets.all(16),
                            child: Text(
                              product.description,
                              style: StoreText.ui(size: 15, height: 1.45, color: StoreColors.textPrimary),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 24),
                    ],
                    if (details != null) ...[
                      LongevityCard(longevity: details.longevity),
                      const SizedBox(height: 24),
                      NotesSection(notes: details.notes),
                    ],
                    const SizedBox(height: 140),
                  ]),
                ),
              ),
            ],
          ),
          // Status-bar backing so content doesn't run under the clock.
          Positioned(
            left: 0,
            right: 0,
            top: 0,
            height: MediaQuery.paddingOf(context).top,
            child: const ColoredBox(color: StoreColors.photo),
          ),
          const _TopButtons(),
          Positioned(left: 0, right: 0, bottom: 0, child: _BuyBar(product: product)),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(product.brand.toUpperCase(), style: StoreText.caption(color: StoreColors.wine, size: 12)),
        const SizedBox(height: 6),
        Text(product.name, style: StoreText.display(size: 32, weight: FontWeight.w700)),
        const SizedBox(height: 14),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            InfoPill(icon: CupertinoIcons.person, label: genderLabel(product.gender)),
            if (product.volume.isNotEmpty) InfoPill(icon: CupertinoIcons.drop, label: '${product.volume} мл'),
            InfoPill(
              icon: CupertinoIcons.star_fill,
              label: '${formatRating(product.rating)} / 5',
              iconColor: StoreColors.gold,
            ),
          ],
        ),
        const SizedBox(height: 18),
        Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Flexible(child: PriceText(product: product, size: 26)),
            if (product.hasSale) ...[const SizedBox(width: 10), ProductBadges(product: product)],
          ],
        ),
      ],
    );
  }
}

/// Floating round back and cart buttons over the gallery.
class _TopButtons extends ConsumerWidget {
  const _TopButtons();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(cartCountProvider);
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        child: Row(
          children: [
            RoundIconButton(
              icon: CupertinoIcons.chevron_back,
              label: 'Назад',
              onTap: () => context.canPop() ? context.pop() : context.go('/catalog'),
            ),
            const Spacer(),
            Badge(
              isLabelVisible: count > 0,
              label: Text('$count'),
              backgroundColor: StoreColors.destructive,
              child: RoundIconButton(icon: CupertinoIcons.bag, label: 'Корзина', onTap: () => context.go('/cart')),
            ),
          ],
        ),
      ),
    );
  }
}

class _BuyBar extends ConsumerWidget {
  const _BuyBar({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final quantity = ref.watch(cartQuantityProvider(product.id));
    final cart = ref.read(cartProvider.notifier);
    return Container(
      padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + MediaQuery.paddingOf(context).bottom),
      decoration: const BoxDecoration(
        color: Color(0xFFFBF8F3),
        border: Border(top: BorderSide(color: StoreColors.separator, width: 0.5)),
      ),
      child: quantity == 0
          ? PillButton(
              label: 'В корзину · ${formatRubles(product.finalPrice)}',
              icon: CupertinoIcons.bag_badge_plus,
              onPressed: () {
                HapticFeedback.mediumImpact();
                cart.add(product);
              },
            )
          : Row(
              children: [
                QuantityStepper(
                  quantity: quantity,
                  height: 50,
                  onChanged: (value) => cart.setQuantity(product.id, value),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: PillButton(label: 'Перейти в корзину', secondary: true, onPressed: () => context.go('/cart')),
                ),
              ],
            ),
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({required this.title, this.error, this.onRetry});

  final String title;
  final Object? error;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          Center(
            child: onRetry == null
                ? StateMessage(
                    icon: CupertinoIcons.exclamationmark_circle,
                    title: title,
                    actionLabel: 'В каталог',
                    onAction: () => context.go('/catalog'),
                  )
                : FailureView(error: error, title: title, onRetry: onRetry),
          ),
          const _TopButtons(),
        ],
      ),
    );
  }
}

/// Page-shaped placeholder while the product loads.
class _ProductSkeleton extends StatelessWidget {
  const _ProductSkeleton();

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final top = MediaQuery.paddingOf(context).top;
    return Scaffold(
      body: Stack(
        children: [
          Shimmer(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(bottom: Radius.circular(28)),
                  child: SkeletonBox(width: width, height: width + top + 44, radius: 0, color: StoreColors.photo),
                ),
                const Padding(
                  padding: EdgeInsets.fromLTRB(20, 24, 20, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SkeletonBox(width: 90, height: 12),
                      SizedBox(height: 12),
                      SkeletonBox(width: 240, height: 28),
                      SizedBox(height: 18),
                      Row(
                        children: [
                          SkeletonBox(width: 78, height: 30, radius: 15),
                          SizedBox(width: 8),
                          SkeletonBox(width: 64, height: 30, radius: 15),
                          SizedBox(width: 8),
                          SkeletonBox(width: 70, height: 30, radius: 15),
                        ],
                      ),
                      SizedBox(height: 22),
                      SkeletonBox(width: 120, height: 24),
                      SizedBox(height: 28),
                      SkeletonBox(height: 12),
                      SizedBox(height: 10),
                      SkeletonBox(height: 12),
                      SizedBox(height: 10),
                      SkeletonBox(width: 200, height: 12),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const _TopButtons(),
        ],
      ),
    );
  }
}
