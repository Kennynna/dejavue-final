import 'dart:async';

import 'package:url_launcher/url_launcher.dart';

/// Shop contacts shared by the footer and the cart.
abstract final class StoreContacts {
  static const phoneDisplay = '+7 (920) 362-32-02';
  static final phoneUri = Uri.parse('tel:+79203623202');
  static final telegramUri = Uri.parse('https://t.me/kennynna');
  static final instagramUri = Uri.parse('https://instagram.com/');

  static void open(Uri uri) => unawaited(launchUrl(uri, mode: LaunchMode.externalApplication));
}
