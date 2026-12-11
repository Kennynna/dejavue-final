import { useRef, useMemo, useEffect, useLayoutEffect, useState } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { Loader2 } from 'lucide-react';
import { useInfiniteProducts } from '@/hooks/useInfiniteProducts';
import { ProductCard } from './product-card';
import { Button } from './ui/button';
import type { IProduct } from '@/types';
import type { CatalogQuery } from '@/lib/catalogRepository';

export function VirtualProductGrid({ filters, sortBy }: { filters?: CatalogQuery; sortBy?: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ columns: 2, rowHeight: 500, scrollMargin: 0 });
  const {
    data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError, error,
    isPlaceholderData, isFetching, refetch,
  } = useInfiniteProducts(16, { ...filters, sortBy });

  const products = useMemo(() => data?.pages.flatMap(page => page.data) ?? [], [data]);
  const rows = useMemo(() => {
    const result: IProduct[][] = [];
    for (let i = 0; i < products.length; i += layout.columns) result.push(products.slice(i, i + layout.columns));
    return result;
  }, [products, layout.columns]);

  // Measure the actual CSS columns/width before paint. The same image ratio and
  // fixed information area determine both real and estimated card heights.
  // This observer stays mounted across query changes.
  useLayoutEffect(() => {
    const element = listRef.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element);
      const columns = Number(style.getPropertyValue('--catalog-columns')) || 2;
      const gap = parseFloat(style.getPropertyValue('--catalog-gap')) || 12;
      const body = parseFloat(style.getPropertyValue('--perfume-card-body')) || 224;
      const maxWidth = parseFloat(style.getPropertyValue('--perfume-card-max-width')) || 300;
      const rect = element.getBoundingClientRect();
      const width = Math.min(maxWidth, (rect.width - gap * (columns - 1)) / columns);
      const rowHeight = (Math.max(0, width - 2) * 5 / 4) + body + 2 + gap;
      const scrollMargin = rect.top + window.scrollY;
      setLayout(previous => previous.columns === columns && Math.abs(previous.rowHeight - rowHeight) < .5 && Math.abs(previous.scrollMargin - scrollMargin) < .5
        ? previous : { columns, rowHeight, scrollMargin });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => layout.rowHeight,
    overscan: 3,
    scrollMargin: layout.scrollMargin,
  });
  useLayoutEffect(() => { virtualizer.measure(); }, [layout.rowHeight, layout.columns, virtualizer]);

  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element || !hasNextPage || isFetchingNextPage || isPlaceholderData || isError) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage();
    }, { rootMargin: '300px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData, isError]);

  const total = data?.pages[0]?.meta.pagination.total ?? 0;
  return <section className="catalog-results" aria-label="Результаты каталога" aria-busy={isFetching}>
    <div className="catalog-results__status" role="status" aria-live="polite">
      {isPlaceholderData ? <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" />Обновляем подборку…</span>
        : isPending ? 'Подбираем ароматы…' : isError ? 'Не удалось обновить подборку' : `Найдено ароматов: ${total}`}
    </div>
    <div ref={listRef} className="catalog-virtual-list">
      {isPending ? <div className="catalog-product-row catalog-skeletons" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <div key={index} className="perfume-card-skeleton"><div className="perfume-card-skeleton__image" /><div className="perfume-card-skeleton__body"><span /><span /><span /></div></div>)}</div>
        : isError ? <div className="catalog-state" role="alert"><h2>Не удалось загрузить ароматы</h2><p>{error.message}</p><Button variant="outline" onClick={() => void refetch()}>Попробовать снова</Button></div>
        : products.length === 0 ? <div className="catalog-state"><h2>Аромат пока не найден</h2><p>Попробуйте изменить условия или снять один из фильтров.</p></div>
        : <div className="catalog-virtual-list__items" inert={isPlaceholderData} style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map(virtualRow => <div
            key={virtualRow.key} data-index={virtualRow.index} ref={virtualizer.measureElement}
            className="catalog-product-row catalog-product-row--virtual"
            style={{ transform: `translateY(${virtualRow.start - layout.scrollMargin}px)` }}
          >{rows[virtualRow.index].map(product => <ProductCard key={product.id} perfume={product} />)}</div>)}
        </div>}
    </div>
    <div ref={loadMoreRef} className="h-px" />
    <div className="catalog-results__more" role="status">
      {isFetchingNextPage ? <><Loader2 className="h-4 w-4 animate-spin" />Загружаем ещё ароматы…</>
        : !isPending && !isError && products.length > 0 && !isPlaceholderData ? `Показано ${products.length} из ${total}` : null}
    </div>
  </section>;
}

export default VirtualProductGrid;
