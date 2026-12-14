import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, Package, Pencil, Search, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import BulkProductActions, { type ApplyBulkAction } from './BulkProductActions';
import { MAX_BULK_PRODUCTS } from '@/lib/productBulk';
import { imageSrc } from '@/lib/catalogRepository';
import { genderLabels, type AdminProduct } from './catalog';
import { getFinalPrice, hasSale } from '@/lib/productPricing';
import { ProductPrice } from '@/components/product-price';

const PAGE_SIZE = 8;
interface Props {
  products: AdminProduct[];
  featuredOnly: boolean;
  pendingId?: number;
  bulkPending: boolean;
  onBulk: ApplyBulkAction;
  onEdit: (product: AdminProduct) => void;
  onCreate: () => void;
  onCatalog: () => void;
  onToggle: (product: AdminProduct, field: 'featured' | 'isActive') => void;
}

export default function AdminCatalog({ products, featuredOnly, pendingId, bulkPending, onBulk, onEdit, onCreate, onCatalog, onToggle }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [selectionError, setSelectionError] = useState('');
  const busy = pendingId !== undefined || bulkPending;
  const clearSelection = () => { setSelectedIds(new Set()); setSelectionError(''); };
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [saleOnly, setSaleOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const filtered = products.filter(p => (!featuredOnly || p.featured)
    && (!saleOnly || hasSale(p)) && (!newOnly || p.isNew)
    && (visibility === 'all' || (visibility === 'active' ? p.isActive : !p.isActive))
    && `${p.name} ${p.brand}`.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')));
  filtered.sort((a, b) => sort === 'price-asc' ? getFinalPrice(a) - getFinalPrice(b) : sort === 'price-desc' ? getFinalPrice(b) - getFinalPrice(a) : sort === 'name' ? a.name.localeCompare(b.name, 'ru') : 0);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search || visibility !== 'all' || saleOnly || newOnly;
  const selectedProducts = products.filter(product => selectedIds.has(product.id));
  const visibleSelectedCount = visible.filter(product => selectedIds.has(product.id)).length;
  function select(ids: number[], checked: boolean) {
    setSelectedIds(current => {
      const next = new Set(current);
      ids.forEach(id => checked ? next.add(id) : next.delete(id));
      return next.size <= MAX_BULK_PRODUCTS ? next : current;
    });
    setSelectionError(checked && new Set([...selectedIds, ...ids]).size > MAX_BULK_PRODUCTS ? `Выберите не больше ${MAX_BULK_PRODUCTS} товаров за одну операцию.` : '');
  }

  return <section className="admin-panel overflow-hidden" aria-label="Список ароматов">
    <fieldset disabled={busy}>
    <div className="flex flex-wrap gap-3 border-b p-4 sm:p-5">
      <label className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Поиск по названию или бренду" placeholder="Название или бренд…" className="h-10 pl-10" value={search} onChange={e => { setSearch(e.target.value); setPage(1); clearSelection(); }} /></label>
      <select aria-label="Видимость товара" className="admin-select w-auto" value={visibility} onChange={e => { setVisibility(e.target.value); setPage(1); clearSelection(); }}><option value="all">Все статусы</option><option value="active">На витрине</option><option value="hidden">Скрытые</option></select>
      <select aria-label="Сортировка товаров" className="admin-select w-auto" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}><option value="default">По умолчанию</option><option value="name">По названию</option><option value="price-asc">Цена: по возрастанию</option><option value="price-desc">Цена: по убыванию</option></select>
    </div>
    <div className="flex flex-wrap gap-5 border-b px-5 py-3 text-xs"><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="accent-primary" checked={saleOnly} onChange={e => { setSaleOnly(e.target.checked); setPage(1); clearSelection(); }} />Акция</label><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="accent-primary" checked={newOnly} onChange={e => { setNewOnly(e.target.checked); setPage(1); clearSelection(); }} />Новое поступление</label></div>
    </fieldset>
    <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3 text-xs text-muted-foreground"><span>Выделение сохраняется между страницами. При смене фильтров сбрасывается.</span><Button variant="link" size="sm" disabled={busy || !filtered.length || filtered.length > MAX_BULK_PRODUCTS} onClick={() => select(filtered.map(product => product.id), true)}>Выбрать все найденные ({filtered.length})</Button>{filtered.length > MAX_BULK_PRODUCTS && <span>Не более {MAX_BULK_PRODUCTS} за одну операцию.</span>}</div>
    {selectionError && <p role="alert" className="px-5 py-3 text-xs text-destructive">{selectionError}</p>}
    <BulkProductActions products={selectedProducts} busy={busy} onApply={onBulk} onClear={clearSelection} onApplied={clearSelection} />
    {visible.length ? <div className="overflow-x-auto"><table className="w-full min-w-[690px] text-left text-xs">
      <thead className="bg-secondary/30 text-[10px] uppercase tracking-wider text-muted-foreground"><tr><th className="w-10 pl-5 py-4"><Checkbox disabled={busy} aria-label="Выбрать текущую страницу" checked={visibleSelectedCount === visible.length ? true : visibleSelectedCount ? 'indeterminate' : false} onCheckedChange={checked => select(visible.map(product => product.id), checked === true)} /></th><th className="px-5 py-4 font-medium">Аромат</th><th className="px-4 py-4 font-medium">Цена / объём</th><th className="px-4 py-4 font-medium">Статус</th><th className="px-4 py-4 font-medium">Избранное</th><th className="px-4 py-4 text-right font-medium">Действия</th></tr></thead>
      <tbody className="divide-y">{visible.map(product => <tr key={product.id} className={`transition-colors hover:bg-secondary/20 ${selectedIds.has(product.id) ? 'bg-primary/5' : ''}`}>
        <td className="pl-5 py-4"><Checkbox disabled={busy} aria-label={`Выбрать: ${product.name}, №${product.id}`} checked={selectedIds.has(product.id)} onCheckedChange={checked => select([product.id], checked === true)} /></td>
        <td className="px-5 py-4"><button disabled={busy} onClick={() => onEdit(product)} className="flex max-w-sm items-center gap-4 text-left"><img src={imageSrc(product.images[0])} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-secondary/50 object-contain p-1" /><span className="min-w-0"><span className="block text-[9px] uppercase tracking-[0.15em] text-muted-foreground">{product.brand}</span><span className="my-1 block font-serif text-xl leading-tight">{product.name}</span><span className="text-[10px] text-muted-foreground">{genderLabels[product.gender]}</span></span></button></td>
        <td className="px-4 py-4"><ProductPrice product={product} /><span className="mt-1 block text-muted-foreground">{product.volume} мл</span><span className="mt-1 block text-[10px] text-primary">{[hasSale(product) ? 'Акция' : '', product.isNew ? 'NEW' : ''].filter(Boolean).join(' · ')}</span></td>
        <td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] ${product.isActive ? 'bg-primary/8 text-primary' : 'bg-secondary text-muted-foreground'}`}><span className={`h-1 w-1 rounded-full ${product.isActive ? 'bg-primary' : 'bg-muted-foreground'}`} />{product.isActive ? 'На витрине' : 'Скрыт'}</span></td>
        <td className="px-4 py-4"><Button variant="ghost" size="icon" disabled={busy} aria-label={`${product.featured ? 'Убрать из избранного' : 'Добавить в избранное'}: ${product.name}`} aria-pressed={product.featured} title={product.featured ? 'Убрать из избранного' : 'Добавить в избранное'} onClick={() => onToggle(product, 'featured')}><Star className={`h-4 w-4 ${product.featured ? 'fill-accent text-accent' : 'text-muted-foreground'}`} /></Button></td>
        <td className="px-4 py-4"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" disabled={busy} onClick={() => onEdit(product)} aria-label={`Редактировать: ${product.name}`} title="Редактировать"><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" disabled={busy} onClick={() => onToggle(product, 'isActive')} aria-label={`${product.isActive ? 'Скрыть' : 'Опубликовать'}: ${product.name}`} title={product.isActive ? 'Скрыть с витрины' : 'Показать на витрине'}>{pendingId === product.id ? <Loader2 className="h-4 w-4 animate-spin" /> : product.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button></div></td>
      </tr>)}</tbody>
    </table></div> : <div className="px-6 py-20 text-center">
      <Package className="mx-auto mb-4 h-8 w-8 text-accent" /><h2 className="font-serif text-3xl">{hasFilters ? 'Ничего не найдено' : featuredOnly ? 'Ваша особенная коллекция' : 'Первая история начинается здесь'}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">{hasFilters ? 'Попробуйте другое название или измените фильтр.' : featuredOnly ? 'Нажмите на звёздочку рядом с ароматом в каталоге, чтобы добавить его в избранное.' : 'Добавьте аромат, фотографии и описание — и он появится на витрине.'}</p>
      <Button variant="outline" className="mt-6" onClick={() => { if (hasFilters) { setSearch(''); setVisibility('all'); setSaleOnly(false); setNewOnly(false); setPage(1); clearSelection(); } else if (featuredOnly) onCatalog(); else onCreate(); }}>{hasFilters ? 'Сбросить фильтры' : featuredOnly ? 'Выбрать ароматы' : 'Добавить аромат'}</Button>
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 text-xs text-muted-foreground"><span>{filtered.length ? `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} из ${filtered.length}` : '0 ароматов'}</span><div className="flex items-center gap-3"><Button variant="outline" size="icon" aria-label="Предыдущая страница" disabled={busy || currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft className="h-4 w-4" /></Button><span>{currentPage} / {pageCount}</span><Button variant="outline" size="icon" aria-label="Следующая страница" disabled={busy || currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}><ChevronRight className="h-4 w-4" /></Button></div></div>
  </section>;
}
