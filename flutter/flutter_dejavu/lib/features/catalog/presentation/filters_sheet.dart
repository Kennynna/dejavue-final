import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../data/product_repository.dart';
import '../domain/catalog_query.dart';
import '../domain/product.dart';
import 'catalog_notifier.dart';

/// iOS action sheet with the sort orders.
void showSortSheet(BuildContext context, WidgetRef ref) {
  final current = ref.read(catalogProvider).query.sort;
  unawaited(
    showCupertinoModalPopup<void>(
      context: context,
      builder: (sheetContext) => CupertinoActionSheet(
        title: const Text('Сортировка'),
        actions: [
          for (final sort in CatalogSort.values)
            CupertinoActionSheetAction(
              isDefaultAction: sort == current,
              onPressed: () {
                Navigator.pop(sheetContext);
                unawaited(ref.read(catalogProvider.notifier).update((q) => q.copyWith(sort: sort)));
              },
              child: Text(sort == current ? '${sort.label}  ✓' : sort.label),
            ),
        ],
        cancelButton: CupertinoActionSheetAction(
          onPressed: () => Navigator.pop(sheetContext),
          child: const Text('Отмена'),
        ),
      ),
    ),
  );
}

/// Bottom sheet that edits a draft query and applies it on "Готово".
void showFiltersSheet(BuildContext context) {
  unawaited(
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useRootNavigator: true,
      useSafeArea: true,
      builder: (_) => const FractionallySizedBox(heightFactor: 0.88, child: _FiltersSheet()),
    ),
  );
}

class _FiltersSheet extends ConsumerStatefulWidget {
  const _FiltersSheet();

  @override
  ConsumerState<_FiltersSheet> createState() => _FiltersSheetState();
}

class _FiltersSheetState extends ConsumerState<_FiltersSheet> {
  late CatalogQuery _draft = ref.read(catalogProvider).query;

  void _edit(CatalogQuery Function(CatalogQuery) change) => setState(() => _draft = change(_draft));

  Set<String> _toggled(Set<String> values, String value) {
    final next = {...values};
    if (!next.remove(value)) next.add(value);
    return next;
  }

  void _apply() {
    unawaited(ref.read(catalogProvider.notifier).setQuery(_draft));
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final brands = ref.watch(brandsProvider);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
          child: Row(
            children: [
              CupertinoButton(
                onPressed: () => _edit((q) => CatalogQuery(sort: q.sort, search: q.search)),
                child: Text('Сбросить', style: StoreText.ui(size: 16, color: StoreColors.wine)),
              ),
              Expanded(
                child: Text(
                  'Фильтры',
                  textAlign: TextAlign.center,
                  style: StoreText.ui(size: 17, weight: FontWeight.w600),
                ),
              ),
              CupertinoButton(
                onPressed: _apply,
                child: Text(
                  'Готово',
                  style: StoreText.ui(size: 16, weight: FontWeight.w600, color: StoreColors.wine),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            padding: EdgeInsets.fromLTRB(16, 4, 16, 24 + MediaQuery.paddingOf(context).bottom),
            children: [
              GroupedSection(
                header: 'Коллекция',
                children: [
                  _SwitchRow(
                    title: 'Только акции',
                    value: _draft.sale,
                    onChanged: (v) => _edit((q) => q.copyWith(sale: v)),
                  ),
                  _SwitchRow(
                    title: 'Новинки',
                    value: _draft.isNew,
                    onChanged: (v) => _edit((q) => q.copyWith(isNew: v)),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              GroupedSection(
                header: 'Пол',
                children: [
                  for (final entry in genderLabels.entries)
                    _CheckRow(
                      title: entry.value,
                      checked: _draft.genders.contains(entry.key),
                      onTap: () => _edit((q) => q.copyWith(genders: _toggled(q.genders, entry.key))),
                    ),
                ],
              ),
              const SizedBox(height: 24),
              GroupedSection(
                header: 'Объём',
                children: [
                  for (final volume in VolumeFilter.values)
                    _CheckRow(
                      title: volume.label,
                      checked: _draft.volume == volume,
                      onTap: () => _edit((q) => q.copyWith(volume: volume)),
                    ),
                ],
              ),
              const SizedBox(height: 24),
              brands.when(
                data: (items) => GroupedSection(
                  header: 'Бренд',
                  children: [
                    for (final brand in items)
                      _CheckRow(
                        title: brand,
                        checked: _draft.brands.contains(brand),
                        onTap: () => _edit((q) => q.copyWith(brands: _toggled(q.brands, brand))),
                      ),
                  ],
                ),
                loading: () => const Padding(padding: EdgeInsets.all(24), child: CupertinoActivityIndicator()),
                error: (_, _) => GroupedSection(
                  header: 'Бренд',
                  children: [
                    GroupedRow(
                      title: 'Не удалось загрузить бренды',
                      subtitle: 'Нажмите, чтобы повторить',
                      onTap: () => ref.invalidate(brandsProvider),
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

class _SwitchRow extends StatelessWidget {
  const _SwitchRow({required this.title, required this.value, required this.onChanged});

  final String title;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return GroupedRow(
      title: title,
      trailing: CupertinoSwitch(value: value, activeTrackColor: StoreColors.wine, onChanged: onChanged),
    );
  }
}

class _CheckRow extends StatelessWidget {
  const _CheckRow({required this.title, required this.checked, required this.onTap});

  final String title;
  final bool checked;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GroupedRow(
      title: title,
      onTap: onTap,
      trailing: Icon(CupertinoIcons.checkmark_alt, size: 20, color: checked ? StoreColors.wine : Colors.transparent),
    );
  }
}
