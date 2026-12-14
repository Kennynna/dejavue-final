export { getProductProfileValidationError, MAX_NOTES_PER_TIER, MAX_NOTE_LENGTH } from '../../../backend/src/domain/product-profile';
export function parseNotesInput(value: string): string[] {
  return value.split(/[,;\n]+/).map(note => note.trim()).filter(Boolean);
}
