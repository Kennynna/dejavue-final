import 'package:flutter/painting.dart';

/// Flat colour tokens for the iOS app. The palette keeps the site's wine and
/// gold, everything else follows iOS grouped-list conventions.
abstract final class StoreColors {
  // Surfaces.
  static const background = Color(0xFFF6F1EA);
  static const surface = Color(0xFFFFFFFF);
  static const photo = Color(0xFFF2ECE3);
  static const fill = Color(0xFFEDE6DC);
  static const separator = Color(0x263C2A1E);

  // Brand.
  static const wine = Color(0xFF6B141F);
  static const wineDark = Color(0xFF3E0C1A);
  static const gold = Color(0xFFC9A46A);
  static const goldLight = Color(0xFFF1DFBA);
  static const onWine = Color(0xFFFBF5EC);

  // Text.
  static const textPrimary = Color(0xFF1E1311);
  static const textSecondary = Color(0xFF7A6A5E);
  static const textTertiary = Color(0xFFA99B8E);

  // States.
  static const destructive = Color(0xFFD7263D);
  static const discountGreen = Color(0xFF2E7D4F);
  static const discountBlue = Color(0xFF2F64A8);
  static const discountRed = Color(0xFFC0303F);

  /// Hero card fill: a plain two-stop gradient, no texture.
  static const heroGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF7A1A28), wineDark],
  );
}
