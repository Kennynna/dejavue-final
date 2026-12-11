import type { ComponentType, SVGProps } from "react";
import { LONGEVITY_INFO, type Longevity } from "@/data/product-details";
import { cn } from '@/lib/utils';

type IconProps = SVGProps<SVGSVGElement>;

/** Флакон — общая часть всех трёх иконок. */
function Bottle() {
  return (
    <g>
      <rect x="21" y="27" width="6" height="4" rx="1" fill="currentColor" />
      <rect
        x="14"
        y="31"
        width="20"
        height="14"
        rx="4"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M18 38h12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
    </g>
  );
}

const wave = (y: number) => `M16 ${y} q4 -3 8 0 t8 0`;

/** Низкая стойкость: одна короткая волна аромата. */
export function LongevityLowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <Bottle />
      <path
        d={wave(22)}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d={wave(15)}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.15"
      />
      <path
        d={wave(8)}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.15"
      />
    </svg>
  );
}

/** Средняя стойкость: две волны. */
export function LongevityMediumIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <Bottle />
      <path
        d={wave(22)}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d={wave(15)}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d={wave(8)}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.15"
      />
    </svg>
  );
}

/** Высокая стойкость: три волны и «искра» шлейфа. */
export function LongevityHighIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <Bottle />
      {[22, 15, 8].map((y) => (
        <path
          key={y}
          d={wave(y)}
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ))}
      <path
        d="M39 6v6M36 9h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const ICONS: Record<Longevity, ComponentType<IconProps>> = {
  low: LongevityLowIcon,
  medium: LongevityMediumIcon,
  high: LongevityHighIcon,
};

export function LongevityIcon({
  level,
  ...props
}: IconProps & { level: Longevity }) {
  const Icon = ICONS[level];
  return <Icon {...props} />;
}

/** Блок «Стойкость»: иконка, подпись и шкала из трёх делений. */
export function LongevityBadge({ level, className }: { level: Longevity; className?: string }) {
  const info = LONGEVITY_INFO[level];
  return (
    <div className={cn("flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4", className)}>
      <LongevityIcon level={level} className="h-14 w-14 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          Стойкость
        </p>
        <p className="text-lg font-semibold text-foreground">
          {info.label}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            · {info.hours}
          </span>
        </p>
        <div
          className="mt-2 flex gap-1.5"
          role="meter"
          aria-label="Стойкость аромата"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={info.level}
          aria-valuetext={info.label}
        >
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 flex-1 rounded-full ${
                step <= info.level ? "bg-primary" : "bg-border"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
