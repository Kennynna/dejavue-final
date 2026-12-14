import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart' show Scaffold;
import 'package:go_router/go_router.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';

/// «О нас»: the shop's story (same text as the site) and why to choose it.
class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom + 24;
    return Scaffold(
      backgroundColor: StoreColors.background,
      body: CustomScrollView(
        slivers: [
          const LargeTitleBar(title: 'О нас', previousTitle: 'Главная'),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16, 4, 16, bottom),
            sliver: SliverList(
              delegate: SliverChildListDelegate.fixed([
                const _Story(),
                const SizedBox(height: 28),
                const _Advantages(),
                const SizedBox(height: 28),
                PillButton(
                  label: 'Перейти в каталог',
                  icon: CupertinoIcons.arrow_right,
                  onPressed: () => context.go('/catalog'),
                ),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

class _Story extends StatelessWidget {
  const _Story();

  @override
  Widget build(BuildContext context) {
    final paragraph = StoreText.ui(size: 15, color: StoreColors.textSecondary, height: 1.45);
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 22, 20, 22),
      decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(20)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('О НАШЕМ МАГАЗИНЕ', style: StoreText.caption(color: StoreColors.gold, size: 12)),
          const SizedBox(height: 10),
          Text(
            'Мы помогаем найти аромат, который расскажет вашу историю',
            style: StoreText.display(size: 28, color: StoreColors.wine, height: 1.15),
          ),
          const SizedBox(height: 14),
          Container(width: 48, height: 1.5, color: StoreColors.gold),
          const SizedBox(height: 14),
          Text(
            'Dejavue Parfume — это пространство, где классика парфюмерии встречается с современными '
            'ароматами. Мы тщательно отбираем коллекции, чтобы вы могли подобрать парфюм для любого '
            'настроения, сезона и повода.',
            style: paragraph,
          ),
          const SizedBox(height: 10),
          Text(
            'В каталоге представлены оригинальные композиции от известных брендов, а команда магазина '
            'всегда готова помочь с выбором и ответить на вопросы. Мы ценим комфорт клиентов: удобная '
            'навигация, прозрачный сервис и быстрая доставка.',
            style: paragraph,
          ),
        ],
      ),
    );
  }
}

class _Advantages extends StatelessWidget {
  const _Advantages();

  @override
  Widget build(BuildContext context) {
    return const GroupedSection(
      header: 'Почему Dejavue',
      children: [
        GroupedRow(
          leading: RowIcon(CupertinoIcons.checkmark_seal_fill),
          title: 'Оригинальная продукция',
          subtitle: '100% подлинные духи',
        ),
        GroupedRow(
          leading: RowIcon(CupertinoIcons.square_stack_3d_up_fill, color: StoreColors.gold),
          title: 'Широкий ассортимент',
          subtitle: 'Бренды со всего мира',
        ),
        GroupedRow(
          leading: RowIcon(CupertinoIcons.car_fill, color: Color(0xFF3D7A5A)),
          title: 'Быстрая доставка',
          subtitle: 'Оперативная доставка по Грозному',
        ),
      ],
    );
  }
}
