/// Temporary (mock) notes and longevity, ported from
/// `frontend/src/data/product-details.ts`. Replace [productDetailsFor] once
/// the API returns these fields; the widgets stay the same.
library;

enum Longevity {
  low('Низкая', 'до 3 часов', 1),
  medium('Средняя', '4–6 часов', 2),
  high('Высокая', '8+ часов', 3);

  const Longevity(this.label, this.hours, this.level);
  final String label;
  final String hours;
  final int level;
}

typedef FragranceNotes = ({List<String> top, List<String> heart, List<String> base});
typedef ProductDetails = ({FragranceNotes notes, Longevity longevity});

const Map<int, ProductDetails> _mockDetails = {
  1: (
    notes: (top: ['Груша', 'Розовый перец'], heart: ['Роза', 'Ладан', 'Шафран'], base: ['Амбра', 'Сандал', 'Ваниль']),
    longevity: Longevity.high,
  ),
  2: (
    notes: (top: ['Бергамот', 'Кардамон'], heart: ['Ладан', 'Жасмин'], base: ['Уд', 'Ветивер', 'Мускус']),
    longevity: Longevity.high,
  ),
  3: (
    notes: (top: ['Альдегиды', 'Груша'], heart: ['Ирис', 'Пион'], base: ['Мускус', 'Кашемировое дерево']),
    longevity: Longevity.medium,
  ),
  4: (
    notes: (top: ['Бергамот', 'Мандарин'], heart: ['Роза', 'Фиалка'], base: ['Мускус', 'Кашемир', 'Амбра']),
    longevity: Longevity.medium,
  ),
  5: (
    notes: (top: ['Грейпфрут', 'Айва'], heart: ['Жасмин', 'Гиацинт'], base: ['Белый мускус', 'Ирис', 'Ветивер']),
    longevity: Longevity.low,
  ),
};

const List<ProductDetails> _fallbacks = [
  (
    notes: (top: ['Бергамот', 'Лимон'], heart: ['Нероли', 'Жасмин'], base: ['Мускус', 'Кедр']),
    longevity: Longevity.low,
  ),
  (
    notes: (top: ['Розовый перец', 'Мандарин'], heart: ['Роза', 'Пачули'], base: ['Ваниль', 'Амбра']),
    longevity: Longevity.medium,
  ),
  (
    notes: (top: ['Шафран', 'Кардамон'], heart: ['Уд', 'Ладан'], base: ['Сандал', 'Кожа', 'Амбра']),
    longevity: Longevity.high,
  ),
];

ProductDetails productDetailsFor(int productId) =>
    _mockDetails[productId] ?? _fallbacks[productId.abs() % _fallbacks.length];
