import 'product.dart';

/// Port of `backend/src/domain/product-pricing.ts`. Amounts are whole rubles.
extension ProductPricing on Product {
  bool get hasSale => price > 0 && salePrice != null && salePrice! > 0 && salePrice! < price;

  int get finalPrice => hasSale ? salePrice! : price;

  int get savings => hasSale ? price - salePrice! : 0;

  /// Floor of the discount percentage, computed in integers.
  int get discountPercent => hasSale ? (savings * 100) ~/ price : 0;
}

/// Ribbon colour for a discount (`getDiscountTone`).
enum DiscountTone { neutral, green, blue, red }

DiscountTone discountTone(int percent) {
  if (percent <= 0) return DiscountTone.neutral;
  if (percent <= 10) return DiscountTone.green;
  if (percent <= 20) return DiscountTone.blue;
  return DiscountTone.red;
}

/// `12 345 ₽` — grouping like `toLocaleString('ru-RU')`.
String formatRubles(int amount) {
  final digits = amount.abs().toString();
  final buffer = StringBuffer(amount < 0 ? '−' : '');
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) buffer.write(' ');
    buffer.write(digits[i]);
  }
  return '$buffer ₽';
}

/// Rating as the site prints it (`4.8`, `5`).
String formatRating(double rating) => rating == rating.roundToDouble() ? rating.toInt().toString() : rating.toString();
