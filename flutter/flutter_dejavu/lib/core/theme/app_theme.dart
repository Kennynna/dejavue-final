import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import 'store_colors.dart';

/// Material theme tuned to feel native on iPhone: system font, Cupertino
/// page transitions, no ink splashes.
ThemeData buildStoreTheme() {
  const scheme = ColorScheme.light(
    primary: StoreColors.wine,
    onPrimary: StoreColors.onWine,
    secondary: StoreColors.gold,
    surface: StoreColors.surface,
    onSurface: StoreColors.textPrimary,
    error: StoreColors.destructive,
    outline: StoreColors.separator,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    platform: TargetPlatform.iOS,
    scaffoldBackgroundColor: StoreColors.background,
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    dividerColor: StoreColors.separator,
    cupertinoOverrideTheme: const CupertinoThemeData(
      primaryColor: StoreColors.wine,
      scaffoldBackgroundColor: StoreColors.background,
      barBackgroundColor: Color(0xE6F6F1EA),
    ),
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
        TargetPlatform.android: CupertinoPageTransitionsBuilder(),
      },
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: StoreColors.background,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      showDragHandle: true,
      dragHandleColor: StoreColors.textTertiary,
    ),
    snackBarTheme: const SnackBarThemeData(
      backgroundColor: StoreColors.textPrimary,
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(14))),
    ),
  );
}
