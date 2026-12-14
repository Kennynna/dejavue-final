import 'package:flutter/material.dart';

import 'store_colors.dart';

/// Cormorant Garamond (bundled in `assets/fonts`, weights 600 and 700) for
/// brand headlines; everything else uses the system font (San Francisco on
/// iOS) through the default theme.
abstract final class StoreText {
  static const _serif = 'Cormorant Garamond';

  static TextStyle display({
    double size = 28,
    FontWeight weight = FontWeight.w600,
    Color color = StoreColors.textPrimary,
    double height = 1.1,
  }) {
    return TextStyle(fontFamily: _serif, fontSize: size, fontWeight: weight, color: color, height: height);
  }

  static TextStyle ui({
    double size = 15,
    FontWeight weight = FontWeight.w400,
    Color color = StoreColors.textPrimary,
    double? height,
    double letterSpacing = 0,
    TextDecoration? decoration,
  }) {
    return TextStyle(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
      decoration: decoration,
      decorationColor: color,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
  }

  /// Small uppercase caption (brand names, section eyebrows).
  static TextStyle caption({Color color = StoreColors.textSecondary, double size = 11}) =>
      ui(size: size, weight: FontWeight.w600, color: color, letterSpacing: 0.6);
}
