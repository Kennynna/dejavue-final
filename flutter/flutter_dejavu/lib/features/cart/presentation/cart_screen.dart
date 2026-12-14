import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/store_contacts.dart';
import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../catalog/domain/product_pricing.dart';
import '../domain/cart_item.dart';
import 'cart_notifier.dart';
import 'cart_widgets.dart';

/// Cart tab: swipe-to-delete rows, delivery toggle, totals, order by phone.
class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends ConsumerState<CartScreen> {
  bool _courier = true;
  bool _pricesStale = false;

  @override
  void initState() {
    super.initState();
    Future.microtask(_refreshPrices);
  }

  Future<void> _refreshPrices() async {
    if (ref.read(cartProvider).isEmpty) return;
    final failure = await ref.read(cartProvider.notifier).refreshPrices();
    if (mounted) setState(() => _pricesStale = failure != null);
  }

  Future<void> _confirmClear() async {
    final confirmed = await showCupertinoDialog<bool>(
      context: context,
      builder: (dialogContext) => CupertinoAlertDialog(
        title: const Text('Очистить корзину?'),
        content: const Text('Все ароматы будут удалены из корзины.'),
        actions: [
          CupertinoDialogAction(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Отмена')),
          CupertinoDialogAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Очистить'),
          ),
        ],
      ),
    );
    if (confirmed ?? false) await ref.read(cartProvider.notifier).clear();
  }

  @override
  Widget build(BuildContext context) {
    final items = ref.watch(cartProvider);
    final subtotal = ref.watch(cartSubtotalProvider);
    final delivery = _courier ? courierDeliveryFeeRubles : 0;
    final tabBar = MediaQuery.paddingOf(context).bottom + 50;
    return Stack(
      children: [
        CustomScrollView(
          slivers: [
            LargeTitleBar(
              title: 'Корзина',
              trailing: items.isEmpty
                  ? null
                  : CupertinoButton(
                      padding: EdgeInsets.zero,
                      onPressed: _confirmClear,
                      child: Text('Очистить', style: StoreText.ui(size: 16, color: StoreColors.wine)),
                    ),
            ),
            if (items.isEmpty)
              SliverFillRemaining(
                hasScrollBody: false,
                child: StateMessage(
                  icon: CupertinoIcons.bag,
                  title: 'Корзина пуста',
                  message: 'Откройте для себя коллекцию оригинальных ароматов',
                  actionLabel: 'Перейти в каталог',
                  onAction: () => context.go('/catalog'),
                ),
              )
            else ...[
              CupertinoSliverRefreshControl(onRefresh: _refreshPrices),
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    if (_pricesStale) ...[
                      StaleBanner(onRetry: () => unawaited(_refreshPrices())),
                      const SizedBox(height: 16),
                    ],
                    GroupedSection(
                      header: '${items.length} ${_positions(items.length)}',
                      footer: 'Смахните влево, чтобы удалить.',
                      children: [for (final item in items) CartRow(key: ValueKey(item.product.id), item: item)],
                    ),
                    const SizedBox(height: 24),
                    GroupedSection(
                      header: 'Доставка',
                      footer: 'Условия доставки и оплаты уточняйте по телефону.',
                      children: [
                        GroupedRow(
                          leading: const RowIcon(CupertinoIcons.car_fill, color: Color(0xFF3D7A5A)),
                          title: 'Курьер по Грозному',
                          subtitle: '+ ${formatRubles(courierDeliveryFeeRubles)}',
                          trailing: CupertinoSwitch(
                            value: _courier,
                            activeTrackColor: StoreColors.wine,
                            onChanged: (value) => setState(() => _courier = value),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    GroupedSection(
                      children: [
                        SummaryRow(label: 'Товары', value: formatRubles(subtotal)),
                        SummaryRow(label: 'Доставка', value: delivery == 0 ? 'Самовывоз' : formatRubles(delivery)),
                        SummaryRow(label: 'Итого', value: formatRubles(subtotal + delivery), emphasized: true),
                      ],
                    ),
                    const SizedBox(height: 16),
                    const OrderNotice(),
                    SizedBox(height: tabBar + 96),
                  ]),
                ),
              ),
            ],
          ],
        ),
        if (items.isNotEmpty)
          Positioned(
            left: 16,
            right: 16,
            bottom: tabBar + 12,
            child: PillButton(
              label: 'Оформить · ${formatRubles(subtotal + delivery)}',
              onPressed: () => _showOrderSheet(context),
            ),
          ),
      ],
    );
  }
}

String _positions(int count) {
  final mod10 = count % 10;
  final mod100 = count % 100;
  if (mod10 == 1 && mod100 != 11) return 'позиция';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'позиции';
  return 'позиций';
}

void _showOrderSheet(BuildContext context) {
  HapticFeedback.selectionClick();
  unawaited(
    showCupertinoModalPopup<void>(
      context: context,
      builder: (sheetContext) {
        void open(Uri uri) {
          Navigator.pop(sheetContext);
          StoreContacts.open(uri);
        }

        return CupertinoActionSheet(
          title: const Text('Оформление заказа'),
          message: const Text('Назовите ароматы из корзины — мы подтвердим наличие и доставку.'),
          actions: [
            CupertinoActionSheetAction(
              isDefaultAction: true,
              onPressed: () => open(StoreContacts.phoneUri),
              child: const Text('Позвонить ${StoreContacts.phoneDisplay}'),
            ),
            CupertinoActionSheetAction(
              onPressed: () => open(StoreContacts.telegramUri),
              child: const Text('Написать в Telegram'),
            ),
            CupertinoActionSheetAction(
              onPressed: () => open(StoreContacts.instagramUri),
              child: const Text('Написать в Instagram'),
            ),
          ],
          cancelButton: CupertinoActionSheetAction(
            onPressed: () => Navigator.pop(sheetContext),
            child: const Text('Отмена'),
          ),
        );
      },
    ),
  );
}
