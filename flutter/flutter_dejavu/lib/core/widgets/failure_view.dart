import 'package:flutter/cupertino.dart';

import '../network/result.dart';
import 'ios_widgets.dart';

/// Error state that tells "no internet" apart from other failures.
class FailureView extends StatelessWidget {
  const FailureView({required this.error, required this.title, this.onRetry, super.key});

  final Object? error;

  /// Title for failures other than a lost connection.
  final String title;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final offline = error is NetworkFailure;
    return StateMessage(
      icon: offline ? CupertinoIcons.wifi_slash : CupertinoIcons.exclamationmark_circle,
      title: offline ? 'Нет подключения к интернету' : title,
      message: offline
          ? 'Проверьте Wi‑Fi или мобильный интернет. Мы обновим данные, как только связь появится.'
          : 'Попробуйте ещё раз чуть позже.',
      actionLabel: onRetry == null ? null : 'Повторить',
      onAction: onRetry,
    );
  }
}
