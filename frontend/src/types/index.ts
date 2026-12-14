import type { FragranceNotes, Longevity, ProductType } from '../../../backend/src/domain/product-profile';
export type { FragranceNotes, Longevity, ProductType } from '../../../backend/src/domain/product-profile';

export type IProduct = {
  productType: ProductType
  notes: FragranceNotes
  longevity: Longevity
  id: number
  name: string
  brand: string
  price: number
  salePrice: number | null
  isNew: boolean
  images: string[]
  gender: string
  volume: string
  rating: number
  description: string
  featured: boolean
}
