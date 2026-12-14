import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/store_colors.dart';
import '../features/cart/presentation/cart_notifier.dart';

/// Tab scaffold: each tab keeps its own scroll position and state.
class StoreShell extends StatelessWidget {
  const StoreShell({required this.shell, super.key});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      extendBody: true,
      body: shell,
      bottomNavigationBar: _TabBar(
        index: shell.currentIndex,
        onTap: (index) {
          HapticFeedback.selectionClick();
          // Tapping the current tab returns it to its root.
          shell.goBranch(index, initialLocation: index == shell.currentIndex);
        },
      ),
    );
  }
}

class _TabBar extends ConsumerWidget {
  const _TabBar({required this.index, required this.onTap});

  final int index;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(cartCountProvider);
    return CupertinoTabBar(
      currentIndex: index,
      onTap: onTap,
      activeColor: StoreColors.wine,
      inactiveColor: StoreColors.textTertiary,
      backgroundColor: const Color(0xF0FBF8F3),
      border: const Border(top: BorderSide(color: StoreColors.separator, width: 0.5)),
      items: [
        const BottomNavigationBarItem(
          icon: Icon(CupertinoIcons.house),
          activeIcon: Icon(CupertinoIcons.house_fill),
          label: 'Главная',
        ),
        const BottomNavigationBarItem(
          icon: Icon(CupertinoIcons.square_grid_2x2),
          activeIcon: Icon(CupertinoIcons.square_grid_2x2_fill),
          label: 'Каталог',
        ),
        BottomNavigationBarItem(
          icon: _CartIcon(count: count, active: false),
          activeIcon: _CartIcon(count: count, active: true),
          label: 'Корзина',
        ),
      ],
    );
  }
}

class _CartIcon extends StatelessWidget {
  const _CartIcon({required this.count, required this.active});

  final int count;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Badge(
      isLabelVisible: count > 0,
      backgroundColor: StoreColors.destructive,
      textColor: Colors.white,
      label: Text('$count'),
      offset: const Offset(8, -4),
      child: Icon(active ? CupertinoIcons.bag_fill : CupertinoIcons.bag),
    );
  }
}
