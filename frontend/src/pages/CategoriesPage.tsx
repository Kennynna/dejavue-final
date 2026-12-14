import { useState } from "react"
import { motion } from "framer-motion"
import { FiltersSidebar } from "../components/filters-sidebar"
import { Button } from "../components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select"
import { ArrowDown, ArrowUp, SlidersHorizontal, X } from "lucide-react"
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "../components/ui/sheet"
import { VirtualProductGrid } from "@/components/virtual-product-grid"
import { useSearchParams } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { volumeFilters } from '@/lib/data'

type SortOption = "default" | "price-asc" | "price-desc" | "rating" | "name"

export default function CategoriesPage() {
  const [params, setParams] = useSearchParams()
  const selectedGenders = params.getAll('genders').filter(g => ['male', 'female', 'unisex'].includes(g))
  const selectedBrands = params.getAll('brands')
  const selectedVolume = ['30', '50', '75', '100+'].includes(params.get('volume') ?? '') ? params.get('volume')! : 'all'
  const sortBy = ['price-asc', 'price-desc', 'rating', 'name'].includes(params.get('sortBy') ?? '') ? params.get('sortBy') as SortOption : 'default'
  const sale = params.get('sale') === 'true'
  const isNew = params.get('new') === 'true'
  const search = (params.get('search') ?? '').slice(0, 255)
  const setFilter = (key: string, value: string | string[], replace = false) => {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      next.delete(key)
      next.delete('page')
      for (const item of Array.isArray(value) ? value : [value]) if (item) next.append(key, item)
      return next
    }, { replace })
  }
  const setSelectedGenders = (value: string[]) => setFilter('genders', value)
  const setSelectedBrands = (value: string[]) => setFilter('brands', value)
  const setSelectedVolume = (value: string) => setFilter('volume', value === 'all' ? '' : value)
  const setSale = (value: boolean) => setFilter('sale', value ? 'true' : '')
  const setIsNew = (value: boolean) => setFilter('new', value ? 'true' : '')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const activeFiltersCount =
    selectedGenders.length + selectedBrands.length + (selectedVolume !== "all" ? 1 : 0) + Number(sale) + Number(isNew) + Number(!!search)

  const clearFilters = () => {
    setParams({})
  }
  const genderLabels: Record<string, string> = { male: 'Мужской', female: 'Женский', unisex: 'Унисекс' }
  const selectedFilters = [
    ...selectedGenders.map(value => ({ id: `gender-${value}`, label: genderLabels[value], remove: () => setSelectedGenders(selectedGenders.filter(item => item !== value)) })),
    ...selectedBrands.map(value => ({ id: `brand-${value}`, label: value.toUpperCase(), remove: () => setSelectedBrands(selectedBrands.filter(item => item !== value)) })),
    ...(selectedVolume !== 'all' ? [{ id: 'volume', label: volumeFilters.find(item => item.value === selectedVolume)?.label ?? selectedVolume, remove: () => setSelectedVolume('all') }] : []),
    ...(sale ? [{ id: 'sale', label: 'Акция', remove: () => setSale(false) }] : []),
    ...(isNew ? [{ id: 'new', label: 'Новое поступление', remove: () => setIsNew(false) }] : []),
    ...(search ? [{ id: 'search', label: `Поиск: ${search}`, remove: () => setFilter('search', '') }] : []),
  ]

  return (
    <div className="catalog-page min-h-screen">
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="catalog-masthead"
      >
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="collection-eyebrow"><span aria-hidden="true" />Наша коллекция<span aria-hidden="true" /></p>
          <div className="collection-title-shadow">
            <div className="collection-title-frame">
              <h1 className="collection-title"><span>Все ароматы</span></h1>
            </div>
          </div>
          <p className="collection-description mx-auto mt-5 max-w-xl px-4 text-sm sm:px-0 sm:text-base">
            Исследуйте полную коллекцию оригинальных духов от лучших парфюмерных домов мира
          </p>
        </div>
      </motion.header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex gap-6 lg:gap-8">
          {/* Desktop Sidebar */}
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="hidden w-64 shrink-0 lg:block"
          >
            <div className="catalog-sidebar">
              <FiltersSidebar
                selectedGenders={selectedGenders}
                setSelectedGenders={setSelectedGenders}
                selectedBrands={selectedBrands}
                setSelectedBrands={setSelectedBrands}
                selectedVolume={selectedVolume}
                setSelectedVolume={setSelectedVolume}
                sale={sale} setSale={setSale} isNew={isNew} setIsNew={setIsNew}
              />
                <Button
                  variant="outline"
                  size="sm"
                  className="catalog-reset mt-4 w-full"
                  disabled={activeFiltersCount === 0}
                  onClick={clearFilters}
                >
                  Сбросить фильтры{activeFiltersCount ? ` (${activeFiltersCount})` : ''}
                </Button>
            </div>
          </motion.aside>

          {/* Main Content */}
          <div className="min-w-0 flex-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6 sm:gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                {/* Mobile Filters */}
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button aria-label="Открыть фильтры" variant="outline" className="h-10 bg-transparent lg:hidden">
                      <SlidersHorizontal className="mr-2 h-4 w-4" />
                      <span className="hidden xs:inline">Фильтры</span>
                      {activeFiltersCount > 0 && (
                        <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                          {activeFiltersCount}
                        </span>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto p-4 sm:w-80 sm:p-6">
                    <SheetTitle className="sr-only">Фильтры каталога</SheetTitle>
                    <SheetDescription className="sr-only">Выберите коллекцию, пол, бренд и объём аромата.</SheetDescription>
                    <FiltersSidebar
                      selectedGenders={selectedGenders}
                      setSelectedGenders={setSelectedGenders}
                      selectedBrands={selectedBrands}
                      setSelectedBrands={setSelectedBrands}
                      selectedVolume={selectedVolume}
                      setSelectedVolume={setSelectedVolume}
                      sale={sale} setSale={setSale} isNew={isNew} setIsNew={setIsNew}
                      isMobile
                    />
                    {activeFiltersCount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 w-full"
                        onClick={() => {
                          clearFilters()
                          setMobileFiltersOpen(false)
                        }}
                      >
                        Сбросить фильтры ({activeFiltersCount})
                      </Button>
                    )}
                  </SheetContent>
                </Sheet>
              </div>

              <div className="flex items-center gap-2 sm:gap-4">

                <Select value={sortBy} onValueChange={v => setFilter('sortBy', v === 'default' ? '' : v)}>
                  <SelectTrigger aria-label="Сортировка ароматов" className="catalog-sort h-10 w-32 text-xs sm:w-48 sm:text-sm">
                    <SelectValue placeholder="Сортировка" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">По умолчанию</SelectItem>
                    <SelectItem value="price-asc">Цена <ArrowUp aria-label="по возрастанию" className="h-3.5 w-3.5" /></SelectItem>
                    <SelectItem value="price-desc">Цена <ArrowDown aria-label="по убыванию" className="h-3.5 w-3.5" /></SelectItem>
                    <SelectItem value="rating">По рейтингу</SelectItem>
                    <SelectItem value="name">По названию</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Input aria-label="Поиск ароматов" placeholder="Поиск по названию или бренду" maxLength={255} className="catalog-search mb-5" value={search} onChange={event => setFilter('search', event.target.value, true)} />
            <div className="catalog-active-filters" aria-label="Выбранные фильтры">
              {selectedFilters.length ? selectedFilters.map(filter => <button key={filter.id} type="button" className="catalog-filter-chip" onClick={filter.remove} aria-label={`Снять фильтр: ${filter.label}`}><span>{filter.label}</span><X aria-hidden="true" className="h-3 w-3" /></button>) : <span className="catalog-active-filters__empty">Вся коллекция · без ограничений</span>}
            </div>
            {/* The query changes without remounting the grid or scrolling the page. */}
            <div>
              <VirtualProductGrid
                filters={{
                  genders: selectedGenders,
                  brands: selectedBrands,
                  volume: selectedVolume,
                  sale: sale || undefined,
                  new: isNew || undefined,
                  search,
                }}
                sortBy={sortBy}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
