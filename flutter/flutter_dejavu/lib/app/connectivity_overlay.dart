import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart' show Material, MaterialType;
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/connectivity.dart';
import '../core/theme/store_colors.dart';
import '../core/theme/store_text.dart';
import '../features/catalog/data/product_repository.dart';
import '../features/catalog/presentation/catalog_notifier.dart';

/// Shows a capsule under the status bar while the device is offline and
/// reloads failed data once the connection is back.
class ConnectivityOverlay extends ConsumerStatefulWidget {
  const ConnectivityOverlay({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<ConnectivityOverlay> createState() => _ConnectivityOverlayState();
}

enum _BannerState { hidden, offline, restored }

class _ConnectivityOverlayState extends ConsumerState<ConnectivityOverlay> {
  _BannerState _banner = _BannerState.hidden;
  Timer? _hideTimer;

  @override
  void initState() {
    super.initState();
    ref.listenManual<bool>(onlineProvider, _onChanged, fireImmediately: true);
  }

  @override
  void dispose() {
    _hideTimer?.cancel();
    super.dispose();
  }

  void _onChanged(bool? wasOnline, bool online) {
    _hideTimer?.cancel();
    if (!online) {
      setState(() => _banner = _BannerState.offline);
      return;
    }
    if (wasOnline == false) {
      unawaited(HapticFeedback.lightImpact());
      _reloadData();
      setState(() => _banner = _BannerState.restored);
      _hideTimer = Timer(const Duration(seconds: 2), () {
        if (mounted) setState(() => _banner = _BannerState.hidden);
      });
    }
  }

  void _reloadData() {
    ref
      ..invalidate(homeCollectionProvider)
      ..invalidate(brandsProvider)
      ..invalidate(productByIdProvider);
    if (ref.exists(catalogProvider) && ref.read(catalogProvider).failure != null) {
      unawaited(ref.read(catalogProvider.notifier).retry());
    }
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    return Stack(
      children: [
        widget.child,
        Positioned(
          top: top + 6,
          left: 0,
          right: 0,
          child: IgnorePointer(
            child: Center(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 320),
                switchInCurve: Curves.easeOutBack,
                switchOutCurve: Curves.easeIn,
                transitionBuilder: (child, animation) => FadeTransition(
                  opacity: animation,
                  child: SlideTransition(
                    position: Tween(begin: const Offset(0, -0.6), end: Offset.zero).animate(animation),
                    child: child,
                  ),
                ),
                child: switch (_banner) {
                  _BannerState.hidden => const SizedBox.shrink(key: ValueKey('hidden')),
                  _BannerState.offline => const _Capsule(
                    key: ValueKey('offline'),
                    icon: CupertinoIcons.wifi_slash,
                    label: 'Нет подключения к интернету',
                    color: StoreColors.textPrimary,
                  ),
                  _BannerState.restored => const _Capsule(
                    key: ValueKey('restored'),
                    icon: CupertinoIcons.wifi,
                    label: 'Подключение восстановлено',
                    color: StoreColors.discountGreen,
                  ),
                },
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _Capsule extends StatelessWidget {
  const _Capsule({required this.icon, required this.label, required this.color, super.key});

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: label,
      child: Material(
        type: MaterialType.transparency,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(100),
            boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 16, offset: Offset(0, 6))],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 16, color: const Color(0xFFFFFFFF)),
              const SizedBox(width: 8),
              Text(
                label,
                style: StoreText.ui(size: 14, weight: FontWeight.w600, color: const Color(0xFFFFFFFF)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
