import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../catalog/domain/product_pricing.dart';
import '../../catalog/presentation/product_image.dart';
import '../domain/cart_item.dart';
import 'cart_notifier.dart';

/// One cart line; swipe left to delete.
class CartRow extends ConsumerWidget {
  const CartRow({required this.item, super.key});

  final CartItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final product = item.product;
    final cart = ref.read(cartProvider.notifier);
    return Dismissible(
      key: ValueKey('cart-${product.id}'),
      direction: DismissDirection.endToStart,
      onDismissed: (_) {
        HapticFeedback.mediumImpact();
        cart.remove(product.id);
      },
      background: Container(
        color: StoreColors.destructive,
        alignment: AlignmentDirectional.centerEnd,
        padding: const EdgeInsetsDirectional.only(end: 24),
        child: const Icon(CupertinoIcons.trash, color: Colors.white),
      ),
      child: Material(
        color: StoreColors.surface,
        child: InkWell(
          onTap: () => context.push('/product/${product.id}'),
          highlightColor: StoreColors.fill,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: SizedBox(
                    width: 76,
                    height: 76,
                    child: ProductImage(source: product.images.firstOrNull, padding: 0.08),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(product.brand.toUpperCase(), maxLines: 1, style: StoreText.caption(size: 10.5)),
                      const SizedBox(height: 2),
                      Text(
                        product.name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: StoreText.ui(size: 15, weight: FontWeight.w600, height: 1.2),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              formatRubles(item.lineTotal),
                              style: StoreText.ui(size: 16, weight: FontWeight.w700),
                            ),
                          ),
                          QuantityStepper(
                            quantity: item.quantity,
                            height: 30,
                            onChanged: (value) => cart.setQuantity(product.id, value),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Label / amount row of the totals block.
class SummaryRow extends StatelessWidget {
  const SummaryRow({required this.label, required this.value, this.emphasized = false, super.key});

  final String label;
  final String value;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final weight = emphasized ? FontWeight.w700 : FontWeight.w400;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: StoreText.ui(size: emphasized ? 17 : 16, weight: weight),
            ),
          ),
          Text(
            value,
            style: StoreText.ui(
              size: emphasized ? 17 : 16,
              weight: weight,
              color: emphasized ? StoreColors.wine : StoreColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

/// Warning shown when current prices could not be fetched.
class StaleBanner extends StatelessWidget {
  const StaleBanner({required this.onRetry, super.key});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
      decoration: BoxDecoration(color: const Color(0xFFFCEFD9), borderRadius: BorderRadius.circular(14)),
      child: Row(
        children: [
          const Icon(CupertinoIcons.exclamationmark_triangle_fill, size: 20, color: Color(0xFFB7791F)),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Не удалось уточнить цены. Обновите корзину перед покупкой.',
              style: StoreText.ui(size: 13, height: 1.3),
            ),
          ),
          CupertinoButton(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            onPressed: onRetry,
            child: Text(
              'Обновить',
              style: StoreText.ui(size: 14, weight: FontWeight.w600, color: StoreColors.wine),
            ),
          ),
        ],
      ),
    );
  }
}

/// Online checkout is not available yet — explains how to order.
class OrderNotice extends StatelessWidget {
  const OrderNotice({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: StoreColors.wine.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(CupertinoIcons.info_circle_fill, size: 20, color: StoreColors.wine),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Онлайн-оплата скоро появится. Пока заказ оформляется по телефону или в мессенджере.',
              style: StoreText.ui(size: 13, height: 1.35, color: StoreColors.textPrimary),
            ),
          ),
        ],
      ),
    );
  }
}
