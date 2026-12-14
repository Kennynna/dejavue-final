import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Last successful API answers, kept on the device so the app can still show
/// the catalog without a connection. Bounded to [_maxEntries] (oldest dropped).
class ResponseCache {
  const ResponseCache(this._prefs);

  final SharedPreferences _prefs;
  static const _prefix = 'api-cache:';
  static const _indexKey = 'api-cache-index';
  static const _maxEntries = 120;

  String? read(Uri uri) => _prefs.getString('$_prefix$uri');

  Future<void> write(Uri uri, List<int> body) async {
    final key = '$_prefix$uri';
    final index = [..._prefs.getStringList(_indexKey) ?? const <String>[]]
      ..remove(key)
      ..add(key);
    while (index.length > _maxEntries) {
      await _prefs.remove(index.removeAt(0));
    }
    await _prefs.setString(key, utf8.decode(body));
    await _prefs.setStringList(_indexKey, index);
  }
}
