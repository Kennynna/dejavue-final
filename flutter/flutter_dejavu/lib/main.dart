import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app/connectivity_overlay.dart';
import 'app/router.dart';
import 'app/splash_overlay.dart';
import 'core/storage/preferences.dart';
import 'core/theme/app_theme.dart';
import 'features/catalog/data/image_framing.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(SystemUiOverlayStyle.dark);
  final (prefs, framing) = await (SharedPreferences.getInstance(), ImageFraming.load()).wait;
  runApp(
    ProviderScope(
      overrides: [sharedPreferencesProvider.overrideWithValue(prefs), imageFramingProvider.overrideWithValue(framing)],
      child: const DejavueApp(),
    ),
  );
}

/// Dejavue Parfume iOS app.
class DejavueApp extends StatelessWidget {
  const DejavueApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Dejavue Parfume',
      debugShowCheckedModeBanner: false,
      theme: buildStoreTheme(),
      routerConfig: storeRouter,
      builder: (context, child) => SplashOverlay(child: ConnectivityOverlay(child: child ?? const SizedBox.shrink())),
    );
  }
}
