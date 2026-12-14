import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../storage/preferences.dart';
import 'connectivity.dart';
import 'response_cache.dart';
import 'result.dart';

/// Thin JSON GET client for `/api/*` (same contract as `catalogRepository.ts`).
///
/// Successful answers are cached; without a connection the last cached
/// answer is returned instead of a [NetworkFailure].
class ApiClient {
  ApiClient(this._http, {ResponseCache? cache, bool Function()? isOnline, String? origin})
    : _cache = cache,
      _isOnline = isOnline ?? _alwaysOnline,
      _origin = origin ?? ApiConfig.origin;

  final http.Client _http;
  final ResponseCache? _cache;
  final bool Function() _isOnline;
  final String _origin;
  static const _timeout = Duration(seconds: 12);

  static bool _alwaysOnline() => true;

  Future<Result<Object?>> getJson(String path, [Map<String, List<String>>? query]) async {
    final uri = Uri.parse('$_origin/api$path').replace(queryParameters: query);
    // Known offline: answer from the cache at once instead of waiting for a timeout.
    if (!_isOnline()) return _fromCache(uri);
    try {
      final response = await _http.get(uri, headers: const {'Accept': 'application/json'}).timeout(_timeout);
      final body = _decode(response.bodyBytes);
      if (response.statusCode < 200 || response.statusCode >= 300) {
        final message = body is Map<String, Object?> && body['message'] is String
            ? body['message']! as String
            : 'Не удалось загрузить данные';
        return Err(HttpFailure(response.statusCode, message));
      }
      await _cache?.write(uri, response.bodyBytes);
      return Ok(body);
    } on SocketException {
      return _fromCache(uri);
    } on TimeoutException {
      return _fromCache(uri);
    } on http.ClientException {
      return _fromCache(uri);
    } on FormatException {
      return const Err(ParseFailure());
    }
  }

  Result<Object?> _fromCache(Uri uri) {
    final cached = _cache?.read(uri);
    if (cached == null) return const Err(NetworkFailure());
    try {
      return Ok(jsonDecode(cached));
    } on FormatException {
      return const Err(NetworkFailure());
    }
  }

  Object? _decode(List<int> bytes) => bytes.isEmpty ? null : jsonDecode(utf8.decode(bytes));
}

final httpClientProvider = Provider<http.Client>((ref) {
  final client = http.Client();
  ref.onDispose(client.close);
  return client;
});

final responseCacheProvider = Provider<ResponseCache>((ref) => ResponseCache(ref.watch(sharedPreferencesProvider)));

final apiClientProvider = Provider<ApiClient>(
  (ref) => ApiClient(
    ref.watch(httpClientProvider),
    cache: ref.watch(responseCacheProvider),
    isOnline: () => ref.read(onlineProvider),
  ),
);
