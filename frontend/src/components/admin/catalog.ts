import { API_ORIGIN, type ProductsPageResponse } from '@/lib/catalogRepository';
import type { IProduct, FragranceNotes, Longevity } from '@/types';

export type AdminProduct = IProduct & {
  isActive: boolean;
  imageDetails: { id: number; url: string }[];
};
export type ProductForm = Omit<AdminProduct, 'id' | 'images' | 'volume' | 'imageDetails' | 'notes' | 'longevity'> & { volumeMl: number; notes: FragranceNotes; longevity: Longevity };
export type ProductEditorFields = Omit<ProductForm, 'notes' | 'longevity'> & { longevity: Longevity | '' };
export const EMPTY_PRODUCT = {
  productType: 'perfume' as const,
  name: '', brand: '', price: 0, volumeMl: 100, gender: 'unisex',
  rating: 0, description: '', featured: false, isActive: true, salePrice: null, isNew: false,
  longevity: '' as const,
};
export const MAX_PHOTOS = 3;
export const money = (value: number) => value.toLocaleString('ru-RU') + ' ₽';
export const genderLabels: Record<string, string> = {
  female: 'Женский', male: 'Мужской', unisex: 'Унисекс',
};

export class AdminApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function adminRequest<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(API_ORIGIN + '/api' + path, { ...init, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join('. ') : body?.message;
    throw new AdminApiError(message || 'Не удалось выполнить запрос. Попробуйте ещё раз.', response.status);
  }
  return response.json();
}

export async function loadAdminCatalog(token: string, signal?: AbortSignal): Promise<AdminProduct[]> {
  const deadline = AbortSignal.timeout(30000);
  const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const result: AdminProduct[] = [];
  for (let page = 1; ; page++) {
    const response = await adminRequest<Omit<ProductsPageResponse, 'data'> & { data: AdminProduct[] }>(
      token, `/admin/products?page=${page}&pageSize=100`, { signal: requestSignal },
    );
    result.push(...response.data);
    if (page >= response.meta.pagination.pageCount) return result;
  }
}

export function validatePhotos(files: File[], slots: number) {
  if (files.length > slots) throw new Error(`Можно добавить ещё ${slots} фото. Максимум — ${MAX_PHOTOS} на товар.`);
  if (files.some(file => !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type))) {
    throw new Error('Выберите фотографии в формате JPEG, PNG, WebP или GIF.');
  }
  if (files.some(file => file.size > 10 * 1024 * 1024)) throw new Error('Каждое фото должно быть не больше 10 МБ.');
}
