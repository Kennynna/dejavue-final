export const PRODUCT_TYPES = ['perfume'] as const;
export type ProductType = typeof PRODUCT_TYPES[number];

export const LONGEVITY_LEVELS = ['low', 'medium', 'high'] as const;
export type Longevity = typeof LONGEVITY_LEVELS[number];
export interface FragranceNotes { top: string[]; heart: string[]; base: string[] }
export const MAX_NOTES_PER_TIER = 20;
export const MAX_NOTE_LENGTH = 100;

export function getProductProfileValidationError(profile: { notes: unknown; longevity: unknown }): string | null {
  if (!profile.notes || typeof profile.notes !== 'object' || Array.isArray(profile.notes)) return 'Укажите верхние, средние и базовые ноты.';
  const notes = profile.notes as Record<string, unknown>;
  if (Object.keys(notes).length !== 3) return 'Укажите только верхние, средние и базовые ноты.';
  for (const [tier, label] of [['top', 'Верхние ноты'], ['heart', 'Ноты сердца'], ['base', 'Базовые ноты']] as const) {
    const values = notes[tier];
    if (!Array.isArray(values) || values.length < 1 || values.length > MAX_NOTES_PER_TIER) return `${label}: укажите от 1 до ${MAX_NOTES_PER_TIER} нот.`;
    if (values.some(note => typeof note !== 'string' || !note.trim() || note.length > MAX_NOTE_LENGTH)) return `${label}: каждая нота должна содержать от 1 до ${MAX_NOTE_LENGTH} символов.`;
    const normalized = values.map(note => (note as string).trim().toLowerCase());
    if (new Set(normalized).size !== normalized.length) return `${label}: удалите повторяющиеся ноты.`;
  }
  if (!LONGEVITY_LEVELS.includes(profile.longevity as Longevity)) return 'Выберите стойкость аромата.';
  return null;
}
