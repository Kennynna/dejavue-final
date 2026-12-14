import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart' show Scaffold;

import '../../../core/config/store_contacts.dart';
import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';

/// «Контакты»: ways to reach the shop, its city and delivery area.
class ContactsScreen extends StatelessWidget {
  const ContactsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom + 24;
    return Scaffold(
      backgroundColor: StoreColors.background,
      body: CustomScrollView(
        slivers: [
          const LargeTitleBar(title: 'Контакты', previousTitle: 'Главная'),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16, 4, 16, bottom),
            sliver: const SliverList(
              delegate: SliverChildListDelegate.fixed([
                _ReachUs(),
                SizedBox(height: 28),
                _Shop(),
                SizedBox(height: 28),
                _Signature(),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

class _ReachUs extends StatelessWidget {
  const _ReachUs();

  @override
  Widget build(BuildContext context) {
    return GroupedSection(
      header: 'Связаться с нами',
      footer: 'Ответим на любые вопросы об ароматах, наличии и доставке.',
      children: [
        GroupedRow(
          leading: const RowIcon(CupertinoIcons.phone_fill, color: Color(0xFF34A853)),
          title: 'Позвонить',
          subtitle: StoreContacts.phoneDisplay,
          chevron: true,
          onTap: () => StoreContacts.open(StoreContacts.phoneUri),
        ),
        GroupedRow(
          leading: const RowIcon(CupertinoIcons.paperplane_fill, color: Color(0xFF2AABEE)),
          title: 'Telegram',
          chevron: true,
          onTap: () => StoreContacts.open(StoreContacts.telegramUri),
        ),
        GroupedRow(
          leading: const RowIcon(CupertinoIcons.camera_fill, color: Color(0xFFD62976)),
          title: 'Instagram',
          chevron: true,
          onTap: () => StoreContacts.open(StoreContacts.instagramUri),
        ),
      ],
    );
  }
}

class _Shop extends StatelessWidget {
  const _Shop();

  @override
  Widget build(BuildContext context) {
    return const GroupedSection(
      header: 'Магазин',
      children: [
        GroupedRow(
          leading: RowIcon(CupertinoIcons.location_solid, color: StoreColors.wine),
          title: 'Адрес',
          subtitle: 'Грозный, Чеченская Республика',
        ),
        GroupedRow(
          leading: RowIcon(CupertinoIcons.cube_box_fill, color: StoreColors.gold),
          title: 'Доставка',
          subtitle: 'По Грозному и всей России',
        ),
      ],
    );
  }
}

class _Signature extends StatelessWidget {
  const _Signature();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('Dejavue Parfume', style: StoreText.display(size: 20, color: StoreColors.wine)),
        const SizedBox(height: 4),
        Text('Оригинальные ароматы · Грозный', style: StoreText.ui(size: 12, color: StoreColors.textTertiary)),
      ],
    );
  }
}
