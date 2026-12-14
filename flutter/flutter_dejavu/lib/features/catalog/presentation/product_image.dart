import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/cupertino.dart';

import '../../../core/config/api_config.dart';
import '../../../core/theme/store_colors.dart';

/// Bottle photo on a flat warm background. `darken` drops the studio
/// photos' white backdrop into the background colour.
///
/// Photos are cached on disk, so products seen once still show offline.
/// While a photo downloads, a spinner sits in its place.
class ProductImage extends StatelessWidget {
  const ProductImage({required this.source, this.padding = 0.12, this.color = StoreColors.photo, super.key});

  final String? source;

  /// Inset as a fraction of the shortest side.
  final double padding;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final url = ApiConfig.imageUrl(source);
    return ColoredBox(
      color: color,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final inset = constraints.biggest.shortestSide * padding;
          return Padding(
            padding: EdgeInsets.all(inset),
            child: url == null
                ? const _Placeholder()
                : CachedNetworkImage(
                    imageUrl: url,
                    fit: BoxFit.contain,
                    color: color,
                    colorBlendMode: BlendMode.darken,
                    fadeInDuration: const Duration(milliseconds: 220),
                    fadeOutDuration: const Duration(milliseconds: 120),
                    placeholder: (_, _) => const _Loading(),
                    errorWidget: (_, _, _) => const _Placeholder(),
                  ),
          );
        },
      ),
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) => const Center(child: CupertinoActivityIndicator(radius: 11));
}

class _Placeholder extends StatelessWidget {
  const _Placeholder();

  @override
  Widget build(BuildContext context) =>
      const Center(child: Icon(CupertinoIcons.drop, color: StoreColors.textTertiary, size: 30));
}
