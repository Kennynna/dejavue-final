import 'package:flutter/material.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../domain/product.dart';
import '../domain/product_pricing.dart';

Color discountColor(int percent) => switch (discountTone(percent)) {
  DiscountTone.green => StoreColors.discountGreen,
  DiscountTone.blue => StoreColors.discountBlue,
  DiscountTone.red || DiscountTone.neutral => StoreColors.discountRed,
};

/// `−15%` and `NEW` capsules shown over the photo.
class ProductBadges extends StatelessWidget {
  const ProductBadges({required this.product, super.key});

  final Product product;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 4,
      runSpacing: 4,
      children: [
        if (product.hasSale)
          _Capsule(label: '−${product.discountPercent}%', color: discountColor(product.discountPercent)),
        if (product.isNew) const _Capsule(label: 'NEW', color: StoreColors.wine),
      ],
    );
  }
}

class _Capsule extends StatelessWidget {
  const _Capsule({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(6)),
      child: Text(
        label,
        style: StoreText.ui(size: 11, weight: FontWeight.w700, color: Colors.white),
      ),
    );
  }
}

/// Final price with the old one struck through.
class PriceText extends StatelessWidget {
  const PriceText({required this.product, this.size = 16, super.key});

  final Product product;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(
            text: formatRubles(product.finalPrice),
            style: StoreText.ui(
              size: size,
              weight: FontWeight.w700,
              color: product.hasSale ? StoreColors.discountRed : StoreColors.textPrimary,
            ),
          ),
          if (product.hasSale)
            TextSpan(
              text: '  ${formatRubles(product.price)}',
              style: StoreText.ui(
                size: size * 0.75,
                color: StoreColors.textTertiary,
                decoration: TextDecoration.lineThrough,
              ),
            ),
        ],
      ),
      maxLines: 1,
      overflow: TextOverflow.fade,
      softWrap: false,
    );
  }
}
