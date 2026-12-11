import type { IProduct } from '@/types';
import { getFinalPrice, hasSale } from '@/lib/productPricing';
import { cn } from '@/lib/utils';

export function ProductPrice({ product, className }: {
  product: Pick<IProduct, 'price' | 'salePrice'>;
  className?: string;
}) {
  return <span className={cn('inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
    {hasSale(product) && <del className="text-[0.7em] font-normal text-muted-foreground" aria-label="Первоначальная цена">{product.price.toLocaleString('ru-RU')} ₽</del>}
    <span className="font-semibold text-primary" aria-label="Цена товара">{getFinalPrice(product).toLocaleString('ru-RU')} ₽</span>
  </span>;
}
