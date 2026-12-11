import type { ReactNode } from 'react';
import { imageSrc } from '@/lib/catalogRepository';
import { getProductImageFraming } from '@/lib/productImageFraming';
import { cn } from '@/lib/utils';
import './product-photo.css';

/** Shared photo stage for catalog cards, product galleries and thumbnails. */
export function ProductPhoto({ src, alt, loading = 'lazy', className, children }: {
  src?: string;
  alt: string;
  loading?: 'eager' | 'lazy';
  className?: string;
  children?: ReactNode;
}) {
  return <div className={cn('product-photo', className)}>
    <img src={imageSrc(src)} alt={alt} loading={loading} decoding="async"
      className="product-photo__image" style={getProductImageFraming(src)} />
    {children}
  </div>;
}
