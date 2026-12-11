import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { getProductsPage, type CatalogQuery } from "@/lib/catalogRepository";
import type { IProduct } from "@/types";

const PAGE_SIZE = 16;

interface StrapiPagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

interface StrapiMeta {
  pagination: StrapiPagination;
}

interface ProductsApiResponse {
  data: IProduct[];
  meta: StrapiMeta;
}

async function fetchProducts(
  page: number,
  pageSize: number,
  query: CatalogQuery,
  signal?: AbortSignal,
): Promise<ProductsApiResponse> {
  return getProductsPage(page, pageSize, query, signal);
}

export const infiniteProductsKeys = {
  all: ["products", "infinite"] as const,
  list: (pageSize: number = PAGE_SIZE) =>
    [...infiniteProductsKeys.all, pageSize] as const,
} as const;

export function useInfiniteProducts(
  pageSize: number = PAGE_SIZE,
  query: CatalogQuery = {},
) {
  return useInfiniteQuery({
    queryKey: [...infiniteProductsKeys.list(pageSize), query],
    queryFn: async ({ pageParam = 1, signal }) => {
      return fetchProducts(pageParam, pageSize, query, signal);
    },
    initialPageParam: 1,
    // Keep the measured layout until the next complete filtered response arrives.
    placeholderData: keepPreviousData,
    getNextPageParam: (lastPage) => {
      const { page, pageCount } = lastPage.meta.pagination;
      return page < pageCount ? page + 1 : undefined;
    },
    getPreviousPageParam: (firstPage) => {
      const { page } = firstPage.meta.pagination;
      return page > 1 ? page - 1 : undefined;
    },
    staleTime: 60_000,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
  });
}

export default useInfiniteProducts;
