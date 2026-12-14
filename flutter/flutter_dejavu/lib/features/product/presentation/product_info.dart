import 'package:flutter/cupertino.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../domain/product_details.dart';

/// Small rounded pill with an icon (gender, volume, rating).
class InfoPill extends StatelessWidget {
  const InfoPill({required this.icon, required this.label, this.iconColor = StoreColors.textSecondary, super.key});

  final IconData icon;
  final String label;
  final Color iconColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(16)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: iconColor),
          const SizedBox(width: 6),
          Text(label, style: StoreText.ui(size: 13, weight: FontWeight.w500)),
        ],
      ),
    );
  }
}

/// Longevity as a label and a three-segment meter.
class LongevityCard extends StatelessWidget {
  const LongevityCard({required this.longevity, super.key});

  final Longevity longevity;

  @override
  Widget build(BuildContext context) {
    return GroupedSection(
      header: 'Стойкость',
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              const RowIcon(CupertinoIcons.timer),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: longevity.label,
                            style: StoreText.ui(size: 16, weight: FontWeight.w600),
                          ),
                          TextSpan(
                            text: '  ${longevity.hours}',
                            style: StoreText.ui(size: 14, color: StoreColors.textSecondary),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        for (var i = 1; i <= 3; i++) ...[
                          if (i > 1) const SizedBox(width: 4),
                          Expanded(
                            child: Container(
                              height: 5,
                              decoration: BoxDecoration(
                                color: i <= longevity.level ? StoreColors.wine : StoreColors.fill,
                                borderRadius: BorderRadius.circular(3),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Top / heart / base notes as rows of tags.
class NotesSection extends StatelessWidget {
  const NotesSection({required this.notes, super.key});

  final FragranceNotes notes;

  @override
  Widget build(BuildContext context) {
    return GroupedSection(
      header: 'Пирамида аромата',
      children: [
        _NotesRow(title: 'Верхние ноты', hint: 'Первые 15–30 минут', notes: notes.top),
        _NotesRow(title: 'Ноты сердца', hint: 'Через 30–60 минут', notes: notes.heart),
        _NotesRow(title: 'Базовые ноты', hint: 'Шлейф, который остаётся дольше всего', notes: notes.base),
      ],
    );
  }
}

class _NotesRow extends StatelessWidget {
  const _NotesRow({required this.title, required this.hint, required this.notes});

  final String title;
  final String hint;
  final List<String> notes;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: StoreText.ui(size: 16, weight: FontWeight.w600)),
          const SizedBox(height: 2),
          Text(hint, style: StoreText.ui(size: 13, color: StoreColors.textSecondary)),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final note in notes)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: StoreColors.wine.withValues(alpha: 0.07),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(note, style: StoreText.ui(size: 13, color: StoreColors.wine)),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
