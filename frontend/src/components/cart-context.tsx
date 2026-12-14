import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import type { IProduct } from "@/types"
import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/catalogRepository'
import { getFinalPrice } from '@/lib/productPricing'
import { getProductProfileValidationError } from '@/lib/productProfile'

const STORAGE_KEY = "dejavue-cart-v2"

// Old saved baskets may predate fragrance profiles; live API products are complete.
type CartProduct = Omit<IProduct, 'notes' | 'longevity'> & Partial<Pick<IProduct, 'notes' | 'longevity'>>
export interface CartItem {
  perfume: CartProduct
  quantity: number
}

interface CartContextType {
  items: CartItem[]
  addToCart: (perfume: IProduct) => void
  removeFromCart: (id: number) => void
  updateQuantity: (id: number, quantity: number) => void
  clearCart: () => void
  totalItems: number
  subtotal: number
  pricingPending: boolean
  pricingError: string | null
  refreshPrices: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

function normalizePerfume(raw: Record<string, unknown>): CartProduct | null {
  const id = Number(raw.id)
  if (!Number.isFinite(id)) return null
  if (raw.productType !== undefined && raw.productType !== 'perfume') return null
  const images = Array.isArray(raw.images)
    ? (raw.images as unknown[]).filter((x): x is string => typeof x === "string")
    : typeof raw.image === "string"
      ? [raw.image]
      : ["/placeholder.svg"]
  const gender = typeof raw.gender === "string" ? raw.gender : "unisex"
  return {
    id,
    productType: 'perfume',
    ...(getProductProfileValidationError({ notes: raw.notes, longevity: raw.longevity }) === null
      ? { notes: raw.notes as IProduct['notes'], longevity: raw.longevity as IProduct['longevity'] } : {}),
    name: typeof raw.name === "string" ? raw.name : "",
    brand: typeof raw.brand === "string" ? raw.brand : "",
    price: typeof raw.price === "number" ? raw.price : 0,
    salePrice: typeof raw.salePrice === 'number' ? raw.salePrice : null,
    isNew: raw.isNew === true,
    images: images.length ? images : ["/placeholder.svg"],
    gender,
    volume: typeof raw.volume === "string" ? raw.volume : "",
    rating: typeof raw.rating === "number" ? raw.rating : 0,
    description: typeof raw.description === "string" ? raw.description : "",
    featured: Boolean(raw.featured),
  }
}

function parseStoredCart(json: string): CartItem[] {
  try {
    const parsed = JSON.parse(json) as unknown
    if (!Array.isArray(parsed)) return []
    const out: CartItem[] = []
    for (const row of parsed) {
      if (!row || typeof row !== "object") continue
      const o = row as Record<string, unknown>
      const quantity = typeof o.quantity === "number" ? o.quantity : 0
      const perfumeRaw = o.perfume
      if (!perfumeRaw || typeof perfumeRaw !== "object") continue
      const perfume = normalizePerfume(perfumeRaw as Record<string, unknown>)
      if (!perfume || quantity < 1) continue
      out.push({ perfume, quantity })
    }
    return out
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [mounted, setMounted] = useState(false)
  const ids = items.map(item => item.perfume.id).sort((a, b) => a - b)
  const prices = useQuery({
    queryKey: ['products', 'cart', ids],
    enabled: mounted && ids.length > 0,
    queryFn: () => Promise.all(ids.map(id => apiRequest<IProduct>(`/products/${id}`))),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: 1,
  })
  const currentProducts = new Map(prices.data?.map(product => [product.id, product]))
  const currentItems = items.map(item => ({ ...item, perfume: currentProducts.get(item.perfume.id) ?? item.perfume }))

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      setItems(parseStoredCart(saved))
    }
  }, [])

  useEffect(() => {
    if (mounted) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    }
  }, [items, mounted])

  const addToCart = (perfume: IProduct) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.perfume.id === perfume.id)
      if (existing) {
        return prev.map((item) => (item.perfume.id === perfume.id ? { perfume, quantity: item.quantity + 1 } : item))
      }
      return [...prev, { perfume, quantity: 1 }]
    })
  }

  const removeFromCart = (id: number) => {
    setItems((prev) => prev.filter((item) => item.perfume.id !== id))
  }

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id)
      return
    }
    setItems((prev) => prev.map((item) => (item.perfume.id === id ? { ...item, quantity } : item)))
  }

  const clearCart = () => setItems([])

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = currentItems.reduce((sum, item) => sum + getFinalPrice(item.perfume) * item.quantity, 0)

  return (
    <CartContext.Provider value={{ items: currentItems, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, subtotal,
      pricingPending: ids.length > 0 && prices.isFetching,
      pricingError: prices.error ? 'Не удалось уточнить цены или наличие. Обновите корзину перед покупкой.' : null,
      refreshPrices: prices.refetch,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within CartProvider")
  return context
}
