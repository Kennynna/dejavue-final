import 'package:flutter/cupertino.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/store_colors.dart';
import '../../../core/theme/store_text.dart';
import '../../../core/widgets/ios_widgets.dart';
import '../../catalog/data/product_repository.dart';
import 'home_widgets.dart';

/// Home tab: hero, quick categories, product shelves, advantages, contacts.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  Future<void> _refresh(WidgetRef ref) async {
    for (final collection in HomeCollection.values) {
      ref.invalidate(homeCollectionProvider(collection));
    }
    try {
      await ref.read(homeCollectionProvider(HomeCollection.featured).future);
    } on Object {
      // The shelves show their own error state.
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bottom = MediaQuery.paddingOf(context).bottom + 24;
    return CustomScrollView(
      slivers: [
        const LargeTitleBar(title: 'Dejavue'),
        CupertinoSliverRefreshControl(onRefresh: () => _refresh(ref)),
        const SliverToBoxAdapter(
          child: Padding(padding: EdgeInsets.fromLTRB(16, 4, 16, 0), child: HeroCard()),
        ),
        const SliverToBoxAdapter(child: CategoryStrip()),
        const SliverToBoxAdapter(
          child: ProductShelf(collection: HomeCollection.sale, title: 'Акции', link: '/catalog?sale=true'),
        ),
        const SliverToBoxAdapter(
          child: ProductShelf(collection: HomeCollection.newArrivals, title: 'Новинки', link: '/catalog?new=true'),
        ),
        const SliverToBoxAdapter(
          child: ProductShelf(collection: HomeCollection.featured, title: 'Популярные', link: '/catalog'),
        ),
        SliverPadding(
          padding: EdgeInsets.fromLTRB(16, 28, 16, bottom),
          sliver: const SliverList(
            delegate: SliverChildListDelegate.fixed([_InfoLinks(), SizedBox(height: 24), _Footnote()]),
          ),
        ),
      ],
    );
  }
}

/// Entry rows to the «О нас» and «Контакты» screens.
class _InfoLinks extends StatelessWidget {
  const _InfoLinks();

  @override
  Widget build(BuildContext context) {
    return GroupedSection(
      header: 'Dejavue',
      children: [
        GroupedRow(
          leading: const RowIcon(CupertinoIcons.info_circle_fill),
          title: 'О нас',
          subtitle: 'Наша история и почему выбирают нас',
          chevron: true,
          onTap: () => context.push('/about'),
        ),
        GroupedRow(
          leading: const RowIcon(CupertinoIcons.phone_fill, color: Color(0xFF34A853)),
          title: 'Контакты',
          subtitle: 'Телефон, Telegram, Instagram, адрес',
          chevron: true,
          onTap: () => context.push('/contacts'),
        ),
      ],
    );
  }
}

class _Footnote extends StatelessWidget {
  const _Footnote();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('Déjà vu Parfume', style: StoreText.display(size: 20, color: StoreColors.wine)),
        const SizedBox(height: 4),
        Text('Оригинальные ароматы · Грозный', style: StoreText.ui(size: 12, color: StoreColors.textTertiary)),
        const SizedBox(height: 12),
        CupertinoButton(
          padding: EdgeInsets.zero,
          minimumSize: const Size(44, 32),
          onPressed: () => context.go('/catalog'),
          child: Text('Посмотреть все ароматы', style: StoreText.ui(size: 15, color: StoreColors.wine)),
        ),
      ],
    );
  }
}
