import type { IProduct } from '@/types';
import { getDiscountPercent, getDiscountTone, hasSale } from '@/lib/productPricing';
import './product-ribbons.css';

export function ProductRibbons({ product }: { product: Pick<IProduct, 'price' | 'salePrice' | 'isNew'> }) {
  const sale = hasSale(product);
  const percent = getDiscountPercent(product);
  if (!sale && !product.isNew) return null;
  return <span className="product-ribbons">
    {sale && <span className={`product-ribbon product-ribbon--${getDiscountTone(percent)}`} aria-label={percent > 0 ? `Скидка ${percent}%` : 'Акция'}><span>{percent > 0 ? `−${percent}%` : 'Акция'}</span></span>}
    {product.isNew && <span className="product-ribbon product-ribbon--new" aria-label="Новое поступление"><span>NEW</span></span>}
  </span>;
}
