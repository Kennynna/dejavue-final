import type { Longevity } from '@/types';
export type { Longevity, FragranceNotes } from '@/types';

export const LONGEVITY_INFO: Record<Longevity, { label: string; hours: string; level: 1 | 2 | 3 }> = {
  low: { label: 'Низкая', hours: 'менее 4 часов', level: 1 },
  medium: { label: 'Средняя', hours: 'от 4 до 8 часов', level: 2 },
  high: { label: 'Высокая', hours: 'от 8 часов', level: 3 },
};
