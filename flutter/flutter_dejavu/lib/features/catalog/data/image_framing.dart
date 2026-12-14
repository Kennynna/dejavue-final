import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Measured bottle bounds for the bundled studio photos
/// (port of `frontend/src/lib/productImageFraming.ts`).
class ImageFraming {
  const ImageFraming(this._frames);

  final Map<String, List<double>> _frames;

  /// Default placement inside the 4:5 stage: 76% × 72% box, 12%/14% offset.
  static const defaultRect = Rect.fromLTWH(0.12, 0.14, 0.76, 0.72);

  static Future<ImageFraming> load() async {
    final raw = jsonDecode(await rootBundle.loadString('assets/data/product-image-framing.json'));
    final frames = <String, List<double>>{};
    if (raw is Map<String, Object?>) {
      for (final MapEntry(:key, :value) in raw.entries) {
        if (value is! Map<String, Object?>) continue;
        final numbers = ['width', 'height', 'x', 'y', 'w', 'h'].map((k) => (value[k] as num?)?.toDouble()).toList();
        if (numbers.contains(null)) continue;
        final [width, height, _, _, w, h] = numbers.cast<double>();
        // Offsets may be 0; sizes must be positive.
        if (width <= 0 || height <= 0 || w <= 0 || h <= 0) continue;
        frames[key] = numbers.cast<double>();
      }
    }
    return ImageFraming(frames);
  }

  static final _filePattern = RegExp(
    r'^(?:/(?:uploads/products|parfume))?/(\d+\.(?:jpg|webp|png))$',
    caseSensitive: false,
  );

  /// Image rect as fractions of the photo stage, or [defaultRect] with
  /// `BoxFit.contain` semantics when the photo has no measured frame.
  ({Rect rect, bool measured}) rectFor(String? source) {
    final match = source == null ? null : _filePattern.firstMatch(source);
    final frame = match == null ? null : _frames[match.group(1)];
    if (frame == null) return (rect: defaultRect, measured: false);
    final [width, height, x, y, w, h] = frame;
    const stageRatio = 4 / 5;
    final sourceRatio = height / width;
    final widthFraction = [0.76 / w, 0.72 / (sourceRatio * stageRatio * h)].reduce((a, b) => a < b ? a : b);
    final heightFraction = widthFraction * sourceRatio * stageRatio;
    return (
      rect: Rect.fromLTWH(
        0.5 - (x + w / 2) * widthFraction,
        0.5 - (y + h / 2) * heightFraction,
        widthFraction,
        heightFraction,
      ),
      measured: true,
    );
  }
}

/// Overridden in `main()` once the asset is loaded.
final imageFramingProvider = Provider<ImageFraming>((ref) => const ImageFraming({}));
