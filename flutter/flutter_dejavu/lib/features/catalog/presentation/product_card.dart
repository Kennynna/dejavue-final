import 'package:flutter/cupertino.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/widgets/shimmer.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../cart/presentation/cart_notifier.dart';
import '../domain/product.dart';
import '../domain/product_pricing.dart';
import 'product_badges.dart';
import 'product_image.dart';

/// Height of the text block under the square photo, before text scaling.
const _bodyHeight = 132.0;

/// Card height for a card [width] wide (square photo + body).
double productCardExtent(BuildContext context, double width) =>
    width + MediaQuery.textScalerOf(context).scale(_bodyHeight);

const _cardRadius = 18.0;
const _cardShadow = [BoxShadow(color: Color(0x0F3C2A1E), blurRadius: 16, offset: Offset(0, 6))];

/// White rounded product card: photo, brand, name, meta, price, add button.
class ProductCard extends StatelessWidget {
  const ProductCard({required this.product, super.key});

  final Product product;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      semanticLabel: '${product.brand} ${product.name}, ${formatRubles(product.finalPrice)}',
      onTap: () => context.push('/product/${product.id}'),
      child: Container(
        decoration: BoxDecoration(
          color: StoreColors.surface,
          borderRadius: BorderRadius.circular(_cardRadius),
          boxShadow: _cardShadow,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AspectRatio(
              aspectRatio: 1,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(6, 6, 6, 0),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(_cardRadius - 6),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      ProductImage(source: product.images.firstOrNull),
                      Positioned(top: 8, left: 8, child: ProductBadges(product: product)),
                    ],
                  ),
                ),
              ),
            ),
            Expanded(child: _CardBody(product: product)),
          ],
        ),
      ),
    );
  }
}

class _CardBody extends StatelessWidget {
  const _CardBody({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    final meta = [if (product.volume.isNotEmpty) '${product.volume} мл', genderLabel(product.gender)].join(' · ');
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            product.brand.toUpperCase(),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: StoreText.caption(size: 10.5),
          ),
          const SizedBox(height: 3),
          Text(
            product.name,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: StoreText.ui(size: 15, weight: FontWeight.w600, height: 1.2),
          ),
          const SizedBox(height: 4),
          Text(
            meta,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: StoreText.ui(size: 12, color: StoreColors.textSecondary),
          ),
          const Spacer(),
          Row(
            children: [
              Expanded(child: PriceText(product: product)),
              const SizedBox(width: 6),
              AddToCartButton(product: product),
            ],
          ),
        ],
      ),
    );
  }
}

/// Round `+` that turns into a stepper once the product is in the cart.
class AddToCartButton extends ConsumerWidget {
  const AddToCartButton({required this.product, super.key});

  final Product product;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final quantity = ref.watch(cartQuantityProvider(product.id));
    final cart = ref.read(cartProvider.notifier);
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 180),
      transitionBuilder: (child, animation) => ScaleTransition(scale: animation, child: child),
      child: quantity == 0
          ? Semantics(
              key: const ValueKey('add'),
              button: true,
              label: 'Добавить в корзину',
              child: GestureDetector(
                onTap: () {
                  HapticFeedback.lightImpact();
                  cart.add(product);
                },
                child: Container(
                  width: 34,
                  height: 34,
                  decoration: const BoxDecoration(color: StoreColors.wine, shape: BoxShape.circle),
                  child: const Icon(CupertinoIcons.plus, size: 17, color: StoreColors.onWine),
                ),
              ),
            )
          : QuantityStepper(
              key: const ValueKey('stepper'),
              quantity: quantity,
              height: 34,
              onChanged: (value) => cart.setQuantity(product.id, value),
            ),
    );
  }
}

/// Card-shaped placeholder with a shimmer while a page loads.
class ProductCardSkeleton extends StatelessWidget {
  const ProductCardSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(_cardRadius)),
      padding: const EdgeInsets.all(6),
      child: Shimmer(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: 1,
              child: Stack(
                children: [
                  const Positioned.fill(
                    child: SkeletonBox(radius: _cardRadius - 6, color: StoreColors.photo),
                  ),
                  Center(
                    child: Icon(CupertinoIcons.drop, size: 30, color: StoreColors.textTertiary.withValues(alpha: 0.5)),
                  ),
                ],
              ),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(6, 12, 6, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SkeletonBox(width: 60, height: 10, radius: 4),
                  SizedBox(height: 8),
                  SkeletonBox(width: 110, height: 14, radius: 4),
                  SizedBox(height: 8),
                  SkeletonBox(width: 80, height: 10, radius: 4),
                  SizedBox(height: 16),
                  Row(
                    children: [
                      SkeletonBox(width: 70, height: 16, radius: 4),
                      Spacer(),
                      SkeletonBox(width: 34, height: 34, radius: 17),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
