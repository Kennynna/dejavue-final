import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart' show Material;
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/store_colors.dart';
import '../core/theme/store_text.dart';
import '../features/catalog/data/product_repository.dart';

/// Launch animation drawn over the app while the home shelf loads.
///
/// The wordmark fades in, a gold line draws under it, then the whole layer
/// fades out. It stays at least [_minimum] and at most [_maximum].
class SplashOverlay extends ConsumerStatefulWidget {
  const SplashOverlay({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<SplashOverlay> createState() => _SplashOverlayState();
}

class _SplashOverlayState extends ConsumerState<SplashOverlay> with TickerProviderStateMixin {
  static const _minimum = Duration(milliseconds: 1500);
  static const _maximum = Duration(seconds: 4);

  late final AnimationController _intro = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1300),
  );
  late final AnimationController _exit = AnimationController(vsync: this, duration: const Duration(milliseconds: 500));
  bool _visible = true;

  @override
  void initState() {
    super.initState();
    unawaited(_run());
  }

  Future<void> _run() async {
    unawaited(_intro.forward());
    await Future.wait([Future<void>.delayed(_minimum), _warmUp()]);
    if (!mounted) return;
    await _exit.forward();
    if (mounted) setState(() => _visible = false);
  }

  /// Starts the first home request so the shelf is ready behind the splash.
  Future<void> _warmUp() async {
    try {
      await ref.read(homeCollectionProvider(HomeCollection.featured).future).timeout(_maximum - _minimum);
    } on Object {
      // Offline or slow: the home screen shows its own state.
    }
  }

  @override
  void dispose() {
    _intro.dispose();
    _exit.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_visible) return widget.child;
    return Stack(
      children: [
        widget.child,
        Positioned.fill(
          child: FadeTransition(
            opacity: ReverseAnimation(CurvedAnimation(parent: _exit, curve: Curves.easeIn)),
            child: ScaleTransition(
              scale: Tween<double>(begin: 1, end: 1.08).animate(CurvedAnimation(parent: _exit, curve: Curves.easeIn)),
              child: _SplashArt(intro: _intro),
            ),
          ),
        ),
      ],
    );
  }
}

class _SplashArt extends StatelessWidget {
  const _SplashArt({required this.intro});

  final Animation<double> intro;

  Animation<double> _interval(double begin, double end, [Curve curve = Curves.easeOutCubic]) => CurvedAnimation(
    parent: intro,
    curve: Interval(begin, end, curve: curve),
  );

  @override
  Widget build(BuildContext context) {
    final logo = _interval(0, 0.55);
    final line = _interval(0.3, 0.8);
    final caption = _interval(0.55, 1);
    return Material(
      color: StoreColors.background,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            FadeTransition(
              opacity: logo,
              child: ScaleTransition(
                scale: Tween<double>(begin: 0.9, end: 1).animate(logo),
                child: Text(
                  'Dejavue',
                  style: StoreText.display(size: 56, weight: FontWeight.w600, color: StoreColors.wine),
                ),
              ),
            ),
            const SizedBox(height: 10),
            SizeTransition(
              sizeFactor: line,
              axis: Axis.horizontal,
              child: Container(width: 140, height: 1.5, color: StoreColors.gold),
            ),
            const SizedBox(height: 14),
            FadeTransition(
              opacity: caption,
              child: SlideTransition(
                position: Tween(begin: const Offset(0, 0.6), end: Offset.zero).animate(caption),
                child: Text(
                  'PARFUME',
                  style: StoreText.ui(size: 13, weight: FontWeight.w600, color: StoreColors.gold, letterSpacing: 6),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
