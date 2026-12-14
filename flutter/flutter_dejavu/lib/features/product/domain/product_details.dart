/// Fragrance profile returned by the catalog API. Missing legacy cached profiles
/// remain absent rather than being replaced with notes inferred from a product ID.
library;

enum Longevity {
  low('Низкая', 'менее 4 часов', 1),
  medium('Средняя', 'от 4 до 8 часов', 2),
  high('Высокая', 'от 8 часов', 3);

  const Longevity(this.label, this.hours, this.level);
  final String label;
  final String hours;
  final int level;
}

typedef FragranceNotes = ({
  List<String> top,
  List<String> heart,
  List<String> base,
});
typedef ProductDetails = ({FragranceNotes notes, Longevity longevity});

ProductDetails? productDetailsFromJson(Object? notes, Object? longevity) {
  if (notes is! Map<String, Object?>) {
    return null;
  }
  final top = _noteTier(notes['top']);
  final heart = _noteTier(notes['heart']);
  final base = _noteTier(notes['base']);
  final level = switch (longevity) {
    'low' => Longevity.low,
    'medium' => Longevity.medium,
    'high' => Longevity.high,
    _ => null,
  };
  if (top == null || heart == null || base == null || level == null) {
    return null;
  }
  return (notes: (top: top, heart: heart, base: base), longevity: level);
}

List<String>? _noteTier(Object? value) {
  if (value is! List<Object?> || value.isEmpty || value.length > 20) {
    return null;
  }
  final notes = <String>[];
  for (final item in value) {
    if (item is! String) {
      return null;
    }
    final note = item.trim();
    if (note.isEmpty || note.length > 100) {
      return null;
    }
    notes.add(note);
  }
  if (notes.map((note) => note.toLowerCase()).toSet().length != notes.length) {
    return null;
  }
  return List<String>.unmodifiable(notes);
}
