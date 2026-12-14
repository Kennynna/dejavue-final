import { Link } from 'react-router-dom'
import { Minus, Plus, Star } from 'lucide-react'
import type { IProduct } from '@/types'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'
import { useCart } from './cart-context'
import { ProductRibbons } from './product-ribbons'
import { ProductPrice } from './product-price'
import { ProductPhoto } from './product-photo'
import './product-card.css'

const genderLabels: Record<string, string> = {
  male: 'Мужской', female: 'Женский', unisex: 'Унисекс',
}
/** Короткие подписи для наклейки на фото; полное название остаётся в aria-label. */
const genderShortLabels: Record<string, string> = {
  male: 'Муж', female: 'Жен', unisex: 'Уни',
}

export function ProductCard({ perfume }: { perfume: IProduct }) {
  const { addToCart, updateQuantity, items } = useCart()
  // Cart membership is derived from the cart, not duplicated in local state/effects.
  const quantity = items.find(item => item.perfume.id === perfume.id)?.quantity ?? 0

  return (
    <Card className="perfume-card" role="article" aria-label={`${perfume.brand} ${perfume.name}`}>
      <CardContent className="perfume-card__content">
        <Link to={`/product/${perfume.id}`} className="perfume-card__visual" aria-label={`${perfume.brand} ${perfume.name} — подробнее`}>
          <ProductPhoto src={perfume.images[0]} alt={perfume.name} />
          <ProductRibbons product={perfume} />
          <span
            className={`perfume-card__gender perfume-card__gender--${perfume.gender}`}
            aria-label={`Пол: ${genderLabels[perfume.gender] ?? perfume.gender}`}
          >
            <span>{genderShortLabels[perfume.gender] ?? perfume.gender}</span>
          </span>
        </Link>
        <div className="perfume-card__body">
          <p className="perfume-card__brand" title={perfume.brand}>{perfume.brand}</p>
          <h3 className="perfume-card__name"><Link to={`/product/${perfume.id}`} title={perfume.name}>{perfume.name}</Link></h3>
          <div className="perfume-card__details">
            <span>{perfume.volume} мл</span>
            <span className="perfume-card__rating" aria-label={`Рейтинг ${perfume.rating} из 5`}><Star aria-hidden="true" className={perfume.rating ? 'fill-accent text-accent' : 'text-muted-foreground'} />{perfume.rating}<span className="perfume-card__rating-max"> / 5</span></span>
          </div>
          <ProductPrice product={perfume} className="perfume-card__price" />
          {quantity > 0 ? (
            <div className="perfume-card__quantity" role="group" aria-label={`Количество: ${perfume.name}`}>
              <Button type="button" variant="ghost" size="icon" aria-label={`Уменьшить количество: ${perfume.name}`} onClick={() => updateQuantity(perfume.id, quantity - 1)}><Minus aria-hidden="true" className="h-3.5 w-3.5" /></Button>
              <span aria-live="polite">{quantity}</span>
              <Button type="button" variant="ghost" size="icon" aria-label={`Увеличить количество: ${perfume.name}`} onClick={() => updateQuantity(perfume.id, quantity + 1)}><Plus aria-hidden="true" className="h-3.5 w-3.5" /></Button>
            </div>
          ) : (
            <Button type="button" variant="outline" className="perfume-card__add" aria-label={`Добавить в корзину: ${perfume.name}`} onClick={() => addToCart(perfume)}><Plus aria-hidden="true" className="h-3.5 w-3.5" />В корзину</Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
