import type { IProduct } from "@/types";
export interface ProductsPageResponse {
  data: IProduct[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}
export interface CatalogQuery {
  genders?: string[];
  brands?: string[];
  volume?: string;
  sortBy?: string;
  sale?: boolean;
  new?: boolean;
  search?: string;
}
export const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN ?? "").replace(
  /\/$/,
  "",
);
export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(API_ORIGIN + "/api" + path, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Не удалось загрузить данные");
  }
  return response.json();
}
export const imageSrc = (url?: string) => {
  if (!url) return "/placeholder.svg";
  // Preserve photos in carts saved before the API migration.
  if (/^\/\d+\.(jpe?g|webp|png)$/i.test(url)) return "/parfume" + url;
  return /^https?:\/\//.test(url) ? url : API_ORIGIN + url;
};
export function getProductsPage(
  page: number,
  pageSize: number,
  query: CatalogQuery = {},
  signal?: AbortSignal,
): Promise<ProductsPageResponse> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  query.genders?.forEach((v) => params.append("genders", v));
  query.brands?.forEach((v) => params.append("brands", v));
  if (query.volume) params.set("volume", query.volume);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sale !== undefined) params.set('sale', String(query.sale));
  if (query.new !== undefined) params.set('new', String(query.new));
  if (query.search) params.set('search', query.search);
  return apiRequest("/products?" + params, { signal });
}
export async function getAllProducts(): Promise<IProduct[]> {
  const result: IProduct[] = [];
  for (let page = 1; ; page++) {
    const response = await getProductsPage(page, 100);
    result.push(...response.data);
    if (page >= response.meta.pagination.pageCount) break;
  }
  return result;
}
