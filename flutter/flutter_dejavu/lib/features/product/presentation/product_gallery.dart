import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../../../core/theme/store_colors.dart';
import '../../catalog/domain/product.dart';
import '../../catalog/presentation/product_badges.dart';
import '../../catalog/presentation/product_image.dart';

/// Swipeable photos with page dots, rounded at the bottom.
class ProductGallery extends StatefulWidget {
  const ProductGallery({required this.product, super.key});

  final Product product;

  @override
  State<ProductGallery> createState() => _ProductGalleryState();
}

class _ProductGalleryState extends State<ProductGallery> {
  int _page = 0;

  @override
  Widget build(BuildContext context) {
    final images = widget.product.images.isEmpty ? const <String?>[null] : widget.product.images;
    final top = MediaQuery.paddingOf(context).top;
    return ClipRRect(
      borderRadius: const BorderRadius.vertical(bottom: Radius.circular(28)),
      child: ColoredBox(
        color: StoreColors.photo,
        child: Padding(
          padding: EdgeInsets.only(top: top + 44),
          child: AspectRatio(
            aspectRatio: 1,
            child: Stack(
              children: [
                PageView.builder(
                  itemCount: images.length,
                  onPageChanged: (page) => setState(() => _page = page),
                  itemBuilder: (context, index) => ProductImage(source: images[index], padding: 0.1),
                ),
                Positioned(left: 20, top: 4, child: ProductBadges(product: widget.product)),
                if (images.length > 1)
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 16,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        for (var i = 0; i < images.length; i++)
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            margin: const EdgeInsets.symmetric(horizontal: 3),
                            width: i == _page ? 18 : 6,
                            height: 6,
                            decoration: BoxDecoration(
                              color: i == _page ? StoreColors.wine : StoreColors.textTertiary.withValues(alpha: 0.5),
                              borderRadius: BorderRadius.circular(3),
                            ),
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

/// White circular button floating over imagery.
class RoundIconButton extends StatelessWidget {
  const RoundIconButton({required this.icon, required this.label, required this.onTap, super.key});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: 40,
          height: 40,
          decoration: const BoxDecoration(
            color: Color(0xEBFFFFFF),
            shape: BoxShape.circle,
            boxShadow: [BoxShadow(color: Color(0x143C2A1E), blurRadius: 8, offset: Offset(0, 2))],
          ),
          child: Icon(icon, size: 20, color: StoreColors.textPrimary),
        ),
      ),
    );
  }
}
