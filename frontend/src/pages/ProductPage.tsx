import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Minus, Plus, Star } from 'lucide-react';
import { apiRequest } from '@/lib/catalogRepository';
import { getProductDetails, type FragranceNotes } from '@/data/product-details';
import { LongevityBadge } from '@/components/longevity-icon';
import { useCart } from '@/components/cart-context';
import { Button } from '@/components/ui/button';
import { ProductPrice } from '@/components/product-price';
import { ProductRibbons } from '@/components/product-ribbons';
import { ProductPhoto } from '@/components/product-photo';
import type { IProduct } from '@/types';
import './product-page.css';

const genderLabels: Record<string, string> = { male: 'Мужской', female: 'Женский', unisex: 'Унисекс' };
const NOTE_TIERS: { key: keyof FragranceNotes; title: string; hint: string }[] = [
  { key: 'top', title: 'Верхние ноты', hint: 'Первые 15–30 минут' },
  { key: 'heart', title: 'Ноты сердца', hint: 'Раскрываются через 30–60 минут' },
  { key: 'base', title: 'Базовые ноты', hint: 'Шлейф, который остаётся дольше всего' },
];

export default function ProductPage() {
  const { id } = useParams();
  const productId = Number(id);
  const valid = Number.isInteger(productId) && productId > 0;
  const { data: product, isPending, error, refetch } = useQuery({
    queryKey: ['products', 'one', productId],
    enabled: valid,
    queryFn: ({ signal }) => apiRequest<IProduct>(`/products/${productId}`, { signal }),
    staleTime: 60_000,
  });

  if (!valid || error) return <section className="product-detail product-detail--state">
    <p className="collection-eyebrow">Коллекция Dejavue</p>
    <h1>{valid ? 'Аромат сейчас недоступен' : 'Аромат не найден'}</h1>
    <p>{error?.message ?? 'Проверьте ссылку или вернитесь в каталог.'}</p>
    <div className="product-detail__state-actions">
      {error && <Button variant="outline" onClick={() => void refetch()}>Попробовать снова</Button>}
      <Button asChild className="product-detail__add"><Link to="/categories">В каталог <ArrowUpRight aria-hidden="true" /></Link></Button>
    </div>
  </section>;

  if (isPending) return <section className="product-detail" aria-label="Загрузка аромата" aria-busy="true">
    <div className="product-detail__container product-detail__skeleton" role="status">
      <span className="sr-only">Загружаем аромат…</span>
      <div className="product-detail__skeleton-photo" aria-hidden="true" />
      <div className="product-detail__skeleton-copy" aria-hidden="true"><span /><span /><span /><span /></div>
    </div>
  </section>;

  // A different product starts its own gallery at the first photo.
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: IProduct }) {
  const details = getProductDetails(product.id);
  const images = product.images.length ? product.images : [undefined];
  const [active, setActive] = useState(0);
  const activeIndex = active < images.length ? active : 0;

  return <article className="product-detail" aria-labelledby="product-title">
    <div className="product-detail__container">
      <nav className="product-detail__navigation" aria-label="Навигация по коллекции">
        <Link to="/categories"><ArrowLeft aria-hidden="true" />Назад в каталог</Link>
        <span>Коллекция Dejavue</span>
      </nav>

      <div className="product-detail__layout">
        <header className="product-detail__heading">
          <p className="product-detail__brand">{product.brand}</p>
          <h1 id="product-title">{product.name}</h1>
          <dl className="product-detail__attributes">
            <div><dt>Аромат</dt><dd>{genderLabels[product.gender] ?? product.gender}</dd></div>
            <div><dt>Объём</dt><dd>{product.volume} мл</dd></div>
            <div><dt>Рейтинг</dt><dd className="product-detail__rating" aria-label={`Рейтинг ${product.rating} из 5`}><Star aria-hidden="true" />{product.rating}<span>/ 5</span></dd></div>
          </dl>
        </header>

        <section className="product-gallery" aria-label="Фотографии аромата">
          <div className="product-gallery__visual">
            <ProductPhoto src={images[activeIndex]} alt={`${product.brand} ${product.name} — фото ${activeIndex + 1}`} loading="eager" />
            <ProductRibbons product={product} />
          </div>
          <div className="product-gallery__caption"><span>{product.brand}</span><span aria-live="polite">{String(activeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}</span></div>
          {images.length > 1 && <div className="product-gallery__thumbnails" aria-label="Выбор фотографии">
            {images.map((src, index) => <button key={`${src ?? 'placeholder'}-${index}`} type="button"
              onClick={() => setActive(index)} aria-label={`Фото ${index + 1}`} aria-pressed={index === activeIndex}>
              <ProductPhoto src={src} alt="" className="product-gallery__thumbnail-photo" />
            </button>)}
          </div>}
        </section>

        <div className="product-detail__information">
          <section className="product-detail__purchase" aria-label="Покупка аромата">
            <div className="product-detail__purchase-price"><p>Цена за флакон</p><ProductPrice product={product} className="product-detail__price" /></div>
            <CartControls product={product} />
          </section>

          {product.description && <section className="product-detail__description" aria-labelledby="product-description-title">
            <h2 id="product-description-title" className="product-detail__section-title">Об аромате</h2>
            <p>{product.description}</p>
          </section>}

          <LongevityBadge level={details.longevity} className="product-detail__longevity" />

          <section className="product-notes" aria-labelledby="product-notes-title">
            <h2 id="product-notes-title" className="product-detail__section-title">Пирамида аромата</h2>
            <ol className="product-notes__pyramid">
              {NOTE_TIERS.map((tier, index) => <li key={tier.key} className="product-notes__tier" data-tier={tier.key}>
                <span className="product-notes__number" aria-hidden="true">0{index + 1}</span>
                <h3>{tier.title}</h3>
                <p className="product-notes__hint">{tier.hint}</p>
                <ul className="product-notes__list">{details.notes[tier.key].map(note => <li key={note}>{note}</li>)}</ul>
              </li>)}
            </ol>
          </section>
        </div>
      </div>

      <div className="product-detail__continue"><Link to="/categories">Открыть всю коллекцию <ArrowUpRight aria-hidden="true" /></Link></div>
    </div>
  </article>;
}

function CartControls({ product }: { product: IProduct }) {
  const { addToCart, updateQuantity, items } = useCart();
  const quantity = items.find(item => item.perfume.id === product.id)?.quantity ?? 0;
  return <div className="product-detail__cart">
    {quantity > 0 ? <div className="product-detail__quantity" role="group" aria-label="Количество флаконов">
      <Button type="button" variant="ghost" size="icon" aria-label="Уменьшить количество" onClick={() => updateQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></Button>
      <span aria-live="polite">{quantity}</span>
      <Button type="button" variant="ghost" size="icon" aria-label="Увеличить количество" onClick={() => updateQuantity(product.id, quantity + 1)}><Plus aria-hidden="true" /></Button>
    </div> : <Button type="button" size="lg" className="product-detail__add" onClick={() => addToCart(product)}><Plus aria-hidden="true" />В корзину</Button>}
    {quantity > 0 && <Link to="/cart" className="product-detail__cart-link">Перейти в корзину <ArrowUpRight aria-hidden="true" /></Link>}
  </div>;
}
