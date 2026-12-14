import 'package:flutter/foundation.dart';

/// Where the Dejavue API lives.
///
/// Override at build time:
/// `flutter run --dart-define=API_ORIGIN=https://api.example.com`.
/// Defaults: the iOS simulator reaches the Mac at `localhost`, the Android
/// emulator at `10.0.2.2`.
abstract final class ApiConfig {
  static const _override = String.fromEnvironment('API_ORIGIN');

  static String get origin {
    if (_override.isNotEmpty) return _override.replaceAll(RegExp(r'/$'), '');
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:4070';
    }
    return 'http://localhost:4070';
  }

  /// Absolute URL of a product image as the API returns it (`/uploads/...`).
  static String? imageUrl(String? path) {
    if (path == null || path.isEmpty) return null;
    if (RegExp(r'^https?://').hasMatch(path)) return path;
    return '$origin$path';
  }
}
