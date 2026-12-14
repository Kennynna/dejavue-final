import 'package:flutter/cupertino.dart';
import 'package:go_router/go_router.dart';

import '../features/cart/presentation/cart_screen.dart';
import '../features/catalog/presentation/catalog_notifier.dart';
import '../features/catalog/presentation/catalog_screen.dart';
import '../features/home/presentation/home_screen.dart';
import '../features/info/presentation/about_screen.dart';
import '../features/info/presentation/contacts_screen.dart';
import '../features/product/presentation/product_screen.dart';
import 'store_shell.dart';

/// Three tabs (Главная, Каталог, Корзина); a product opens full screen over
/// the tab bar with the iOS swipe-back gesture.
final storeRouter = GoRouter(
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) => StoreShell(shell: shell),
      branches: [
        StatefulShellBranch(
          routes: [GoRoute(path: '/', builder: (context, state) => const HomeScreen())],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/catalog',
              builder: (context, state) =>
                  CatalogScreen(initialQuery: catalogQueryFromParams(state.uri.queryParameters)),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [GoRoute(path: '/cart', builder: (context, state) => const CartScreen())],
        ),
      ],
    ),
    GoRoute(
      path: '/categories',
      redirect: (context, state) => state.uri.replace(path: '/catalog').toString(),
    ),
    GoRoute(
      path: '/about',
      pageBuilder: (context, state) => CupertinoPage(key: state.pageKey, child: const AboutScreen()),
    ),
    GoRoute(
      path: '/contacts',
      pageBuilder: (context, state) => CupertinoPage(key: state.pageKey, child: const ContactsScreen()),
    ),
    GoRoute(
      path: '/product/:id',
      pageBuilder: (context, state) => CupertinoPage(
        key: state.pageKey,
        child: ProductScreen(productId: int.tryParse(state.pathParameters['id'] ?? '')),
      ),
    ),
  ],
);
