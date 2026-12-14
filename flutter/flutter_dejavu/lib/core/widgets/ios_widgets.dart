import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/store_colors.dart';
import '../theme/store_text.dart';

/// Collapsing iOS large-title bar with the brand serif.
class LargeTitleBar extends StatelessWidget {
  const LargeTitleBar({required this.title, this.trailing, this.previousTitle, super.key});

  final String title;
  final Widget? trailing;

  /// Shows an iOS back button labelled with the previous screen's title.
  final String? previousTitle;

  @override
  Widget build(BuildContext context) {
    return CupertinoSliverNavigationBar(
      largeTitle: Text(title, style: StoreText.display(size: 34, weight: FontWeight.w700)),
      middle: Text(title, style: StoreText.ui(size: 17, weight: FontWeight.w600)),
      alwaysShowMiddle: false,
      leading: previousTitle == null
          ? null
          : CupertinoNavigationBarBackButton(previousPageTitle: previousTitle, color: StoreColors.wine),
      trailing: trailing,
      backgroundColor: const Color(0xF2F6F1EA),
      border: null,
      transitionBetweenRoutes: false,
    );
  }
}

/// Scales down slightly while pressed, like UIKit cells and buttons.
class Pressable extends StatefulWidget {
  const Pressable({required this.child, this.onTap, this.semanticLabel, super.key});

  final Widget child;
  final VoidCallback? onTap;
  final String? semanticLabel;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _pressed = false;

  void _set(bool value) {
    if (widget.onTap != null && value != _pressed) setState(() => _pressed = value);
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: widget.onTap != null,
      label: widget.semanticLabel,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => _set(true),
        onTapUp: (_) => _set(false),
        onTapCancel: () => _set(false),
        onTap: widget.onTap,
        child: AnimatedScale(
          scale: _pressed ? 0.97 : 1,
          duration: const Duration(milliseconds: 120),
          child: AnimatedOpacity(
            opacity: _pressed ? 0.85 : 1,
            duration: const Duration(milliseconds: 120),
            child: widget.child,
          ),
        ),
      ),
    );
  }
}

/// Primary rounded button (wine fill) or secondary (tinted fill).
class PillButton extends StatelessWidget {
  const PillButton({
    required this.label,
    required this.onPressed,
    this.icon,
    this.secondary = false,
    this.height = 50,
    super.key,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final bool secondary;
  final double height;

  @override
  Widget build(BuildContext context) {
    final foreground = secondary ? StoreColors.wine : StoreColors.onWine;
    return Pressable(
      onTap: onPressed == null
          ? null
          : () {
              HapticFeedback.selectionClick();
              onPressed!();
            },
      child: Container(
        height: height,
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        decoration: BoxDecoration(
          color: secondary ? StoreColors.wine.withValues(alpha: 0.08) : StoreColors.wine,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[Icon(icon, size: 19, color: foreground), const SizedBox(width: 8)],
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: StoreText.ui(size: 16, weight: FontWeight.w600, color: foreground),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// `−  2  +` pill. [quantity] 1 with minus removes the item (caller decides).
class QuantityStepper extends StatelessWidget {
  const QuantityStepper({required this.quantity, required this.onChanged, this.height = 34, super.key});

  final int quantity;
  final ValueChanged<int> onChanged;
  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      decoration: BoxDecoration(color: StoreColors.wine, borderRadius: BorderRadius.circular(height / 2)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _StepButton(
            icon: quantity <= 1 ? CupertinoIcons.trash : CupertinoIcons.minus,
            label: 'Уменьшить количество',
            size: height,
            onTap: () => onChanged(quantity - 1),
          ),
          ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 18),
            child: Text(
              '$quantity',
              textAlign: TextAlign.center,
              style: StoreText.ui(size: 15, weight: FontWeight.w600, color: StoreColors.onWine),
            ),
          ),
          _StepButton(
            icon: CupertinoIcons.plus,
            label: 'Увеличить количество',
            size: height,
            onTap: () => onChanged(quantity + 1),
          ),
        ],
      ),
    );
  }
}

class _StepButton extends StatelessWidget {
  const _StepButton({required this.icon, required this.label, required this.size, required this.onTap});

  final IconData icon;
  final String label;
  final double size;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: SizedBox(
          width: size,
          height: size,
          child: Icon(icon, size: size * 0.45, color: StoreColors.onWine),
        ),
      ),
    );
  }
}

/// Filter / quick-action chip.
class StoreChip extends StatelessWidget {
  const StoreChip({required this.label, required this.onTap, this.selected = false, this.icon, super.key});

  final String label;
  final VoidCallback onTap;
  final bool selected;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final color = selected ? StoreColors.onWine : StoreColors.textPrimary;
    return Pressable(
      onTap: () {
        HapticFeedback.selectionClick();
        onTap();
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        height: 34,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: selected ? StoreColors.wine : StoreColors.surface,
          borderRadius: BorderRadius.circular(17),
          border: Border.all(color: selected ? StoreColors.wine : StoreColors.separator, width: 0.5),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[Icon(icon, size: 15, color: color), const SizedBox(width: 6)],
            Text(
              label,
              style: StoreText.ui(size: 14, weight: FontWeight.w500, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

/// White rounded block of rows, iOS "inset grouped" style.
class GroupedSection extends StatelessWidget {
  const GroupedSection({required this.children, this.header, this.footer, super.key});

  final List<Widget> children;
  final String? header;
  final String? footer;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (header != null)
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(16, 0, 16, 8),
            child: Text(header!.toUpperCase(), style: StoreText.caption(size: 12)),
          ),
        DecoratedBox(
          decoration: BoxDecoration(color: StoreColors.surface, borderRadius: BorderRadius.circular(14)),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (var i = 0; i < children.length; i++) ...[
                  if (i > 0) const Divider(height: 0.5, thickness: 0.5, indent: 16, color: StoreColors.separator),
                  children[i],
                ],
              ],
            ),
          ),
        ),
        if (footer != null)
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(16, 8, 16, 0),
            child: Text(footer!, style: StoreText.ui(size: 13, color: StoreColors.textSecondary, height: 1.35)),
          ),
      ],
    );
  }
}

/// One row inside a [GroupedSection].
class GroupedRow extends StatelessWidget {
  const GroupedRow({
    required this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.onTap,
    this.chevron = false,
    this.titleColor = StoreColors.textPrimary,
    super.key,
  });

  final String title;
  final String? subtitle;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool chevron;
  final Color titleColor;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: StoreColors.surface,
      child: InkWell(
        onTap: onTap,
        highlightColor: StoreColors.fill,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
            child: Row(
              children: [
                if (leading != null) ...[leading!, const SizedBox(width: 12)],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(title, style: StoreText.ui(size: 16, color: titleColor)),
                      if (subtitle != null) ...[
                        const SizedBox(height: 2),
                        Text(subtitle!, style: StoreText.ui(size: 13, color: StoreColors.textSecondary)),
                      ],
                    ],
                  ),
                ),
                if (trailing != null) ...[const SizedBox(width: 8), trailing!],
                if (chevron) ...[
                  const SizedBox(width: 6),
                  const Icon(CupertinoIcons.chevron_forward, size: 16, color: StoreColors.textTertiary),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Rounded square icon used as a row leading (Settings-app style).
class RowIcon extends StatelessWidget {
  const RowIcon(this.icon, {this.color = StoreColors.wine, super.key});

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 30,
      height: 30,
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(7)),
      child: Icon(icon, size: 17, color: Colors.white),
    );
  }
}

/// Centered empty / error message with an optional action.
class StateMessage extends StatelessWidget {
  const StateMessage({
    required this.icon,
    required this.title,
    this.message,
    this.actionLabel,
    this.onAction,
    super.key,
  });

  final IconData icon;
  final String title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 48),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 52, color: StoreColors.textTertiary),
          const SizedBox(height: 16),
          Text(
            title,
            textAlign: TextAlign.center,
            style: StoreText.ui(size: 20, weight: FontWeight.w600),
          ),
          if (message != null) ...[
            const SizedBox(height: 8),
            Text(
              message!,
              textAlign: TextAlign.center,
              style: StoreText.ui(size: 15, color: StoreColors.textSecondary, height: 1.35),
            ),
          ],
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 20),
            PillButton(label: actionLabel!, onPressed: onAction, height: 44),
          ],
        ],
      ),
    );
  }
}
