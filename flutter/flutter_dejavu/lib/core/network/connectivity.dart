import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

bool _isOnline(List<ConnectivityResult> results) => results.any((result) => result != ConnectivityResult.none);

/// `true` while the device has any network interface up.
///
/// Starts optimistic so a slow platform answer never flashes the offline UI.
final isOnlineProvider = StreamProvider<bool>((ref) async* {
  final connectivity = Connectivity();
  yield _isOnline(await connectivity.checkConnectivity());
  yield* connectivity.onConnectivityChanged.map(_isOnline).distinct();
});

/// Synchronous view of [isOnlineProvider] for widgets.
final onlineProvider = Provider<bool>((ref) => ref.watch(isOnlineProvider).value ?? true);
