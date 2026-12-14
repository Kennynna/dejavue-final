import { useState, type FormEvent } from 'react';
import { Camera, ImagePlus, Loader2, Save, Star, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { imageSrc } from '@/lib/catalogRepository';
import { EMPTY_PRODUCT, MAX_PHOTOS, validatePhotos, type AdminProduct, type ProductForm, type ProductEditorFields } from './catalog';
import { getProductProfileValidationError, parseNotesInput } from '@/lib/productProfile';
import { LONGEVITY_INFO } from '@/data/product-details';
import type { Longevity, FragranceNotes } from '@/types';
import { getDiscountPercent, getSavings, getSaleValidationError } from '@/lib/productPricing';
import { money } from './catalog';

export type SaveProduct = (id: number | undefined, form: ProductForm, files: File[], onSaved: (product: AdminProduct) => void, onUploaded: () => void) => Promise<void>;
interface Props {
  product: AdminProduct | null;
  onClose: () => void;
  onSave: SaveProduct;
  onPhotoAction: (id: number, imageIds: number[] | number) => Promise<void>;
}

export default function ProductEditor(props: Props) {
  if (props.product && props.product.productType !== 'perfume') return <Dialog open onOpenChange={open => { if (!open) props.onClose(); }}><DialogContent><DialogHeader><DialogTitle>Тип товара пока не поддерживается</DialogTitle><DialogDescription>Для этого типа нужен отдельный редактор.</DialogDescription></DialogHeader></DialogContent></Dialog>;
  return <PerfumeProductEditor {...props} />;
}

function PerfumeProductEditor({ product, onClose, onSave, onPhotoAction }: Props) {
  const [id, setId] = useState(product?.id);
  const [photos, setPhotos] = useState(product?.imageDetails ?? []);
  const [form, setForm] = useState<ProductEditorFields>(product ? {
    productType: 'perfume',
    name: product.name, brand: product.brand, price: product.price, volumeMl: Number(product.volume),
    gender: product.gender, rating: product.rating, description: product.description,
    featured: product.featured, isActive: product.isActive,
    salePrice: product.salePrice ?? null, isNew: product.isNew ?? false,
    longevity: product.longevity ?? '',
  } : { ...EMPTY_PRODUCT });
  const [noteInputs, setNoteInputs] = useState({ top: product?.notes?.top.join(', ') ?? '', heart: product?.notes?.heart.join(', ') ?? '', base: product?.notes?.base.join(', ') ?? '' });
  const notes: FragranceNotes = { top: parseNotesInput(noteInputs.top), heart: parseNotesInput(noteInputs.heart), base: parseNotesInput(noteInputs.base) };
  const [files, setFiles] = useState<File[]>([]);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<number>();
  const slots = MAX_PHOTOS - photos.length;
  const priceError = getSaleValidationError(form);
  const update = <K extends keyof ProductEditorFields>(key: K, value: ProductEditorFields[K]) => setForm(f => ({ ...f, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      if (priceError) throw new Error(priceError);
      const profileError = getProductProfileValidationError({ notes, longevity: form.longevity });
      if (profileError) throw new Error(profileError);
      if (!form.longevity) throw new Error('Выберите стойкость.');
      validatePhotos(files, slots);
      await onSave(id, { ...form, notes, longevity: form.longevity }, files, saved => { setId(saved.id); setPhotos(saved.imageDetails); }, () => { setFiles([]); setFileKey(k => k + 1); });
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : 'Не удалось сохранить товар'); }
    finally { setBusy(false); }
  }
  async function photoAction(imageId: number, remove: boolean) {
    if (!id) return;
    setBusy(true); setError('');
    const reordered = [photos.find(p => p.id === imageId)!, ...photos.filter(p => p.id !== imageId)];
    try {
      await onPhotoAction(id, remove ? imageId : reordered.map(p => p.id));
      setPhotos(current => remove ? current.filter(p => p.id !== imageId) : reordered);
      setConfirmation(undefined);
    } catch (e) { setError(e instanceof Error ? e.message : 'Не удалось обновить фото'); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent className="admin-workspace max-h-[90dvh] overflow-y-auto p-0 sm:max-w-2xl" showCloseButton={!busy}>
      <DialogHeader className="border-b px-6 py-5 text-left">
        <p className="admin-eyebrow">Каталог / {id ? `Товар №${id}` : 'Новый аромат'}</p>
        <DialogTitle className="admin-heading text-3xl">{id ? 'Редактировать аромат' : 'Пополнить коллекцию'}</DialogTitle>
        <DialogDescription>Детали, которые помогут найти свой аромат.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="admin-field sm:col-span-2">Тип товара<Input value="Парфюмерия" readOnly /></label>
            <label className="admin-field sm:col-span-2">Название<Input autoFocus required maxLength={500} value={form.name} onChange={e => update('name', e.target.value)} placeholder="Название аромата" /></label>
            <label className="admin-field">Бренд<Input required maxLength={255} value={form.brand} onChange={e => update('brand', e.target.value)} placeholder="Парфюмерный дом" /></label>
            <label className="admin-field">Для кого<select className="admin-select" value={form.gender} onChange={e => update('gender', e.target.value)}><option value="unisex">Унисекс</option><option value="female">Женский</option><option value="male">Мужской</option></select></label>
            <label className="admin-field">Объём, мл<Input type="number" required min={1} max={100000} step={1} value={form.volumeMl} onChange={e => update('volumeMl', Number(e.target.value))} /></label>
            <label className="admin-field sm:col-span-2">Описание<textarea className="admin-select min-h-28 resize-y" maxLength={20000} value={form.description} onChange={e => update('description', e.target.value)} placeholder="Характер аромата, впечатления и особенности…" /></label>
            <label className="admin-field">Рейтинг<select className="admin-select" value={form.rating} onChange={e => update('rating', Number(e.target.value))}>{[0, 1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n === 0 ? 'Без оценки' : `${n} из 5`}</option>)}</select></label>
          </div>
          <section className="space-y-4 rounded-xl border p-4" aria-labelledby="product-profile-heading">
            <h3 id="product-profile-heading" className="text-sm font-medium">Ноты и стойкость</h3>
            <p className="text-xs leading-5 text-muted-foreground">Все поля обязательны. Ноты разделяйте запятой или переносом строки. До 20 нот в каждой группе, до 100 символов на ноту.</p>
            {([['top', 'Верхние ноты'], ['heart', 'Ноты сердца (средние)'], ['base', 'Базовые ноты (нижние)']] as const).map(([key, label]) => <div key={key} className="admin-field"><label htmlFor={`product-notes-${key}`}>{label}</label><textarea id={`product-notes-${key}`} required maxLength={2400} className="admin-select min-h-20 resize-y" value={noteInputs[key]} onChange={event => setNoteInputs(current => ({ ...current, [key]: event.target.value }))} placeholder="Например: бергамот, розовый перец" /></div>)}
            <div className="admin-field"><label htmlFor="product-longevity">Стойкость</label><select id="product-longevity" required className="admin-select" value={form.longevity} onChange={event => update('longevity', event.target.value as Longevity | '')}><option value="" disabled>Выберите стойкость</option>{(Object.entries(LONGEVITY_INFO) as [Longevity, typeof LONGEVITY_INFO[Longevity]][]).map(([value, info]) => <option key={value} value={value}>{info.label} · {info.hours}</option>)}</select></div>
            <p className="text-xs leading-5 text-muted-foreground">Стойкость оценивается на коже: низкая — менее 4 часов; средняя — от 4 до 8 часов; высокая — от 8 часов. Выбирайте по данным производителя или результатам тестирования, а не только по концентрации.</p>
          </section>
          <section className="space-y-4 rounded-xl border bg-secondary/20 p-4" aria-labelledby="product-pricing-heading">
            <h3 id="product-pricing-heading" className="text-sm font-medium">Цена и скидка</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="admin-field">Основная цена, ₽<Input type="number" required min={0} max={2147483647} step={1} value={form.price} onChange={e => update('price', Number(e.target.value))} /></label>
              <label className="admin-field">Новая цена, ₽<Input type="number" min={1} max={Math.max(0, form.price - 1)} step={1} value={form.salePrice ?? ''} placeholder="Без скидки" aria-invalid={!!priceError} aria-describedby={priceError ? 'sale-price-error' : undefined} onChange={e => update('salePrice', e.target.value === '' ? null : Number(e.target.value))} /></label>
              <label className="admin-field">Размер скидки<output className="admin-select">{getDiscountPercent(form)}%</output></label>
              <label className="admin-field">Экономия<output className="admin-select">{money(getSavings(form))}</output></label>
            </div>
            {priceError && <p id="sale-price-error" role="alert" className="text-xs text-destructive">{priceError}</p>}
            {form.salePrice !== null && <Button type="button" variant="outline" size="sm" onClick={() => update('salePrice', null)}>Удалить скидку</Button>}
          </section>
          <section className="space-y-4 border-t pt-5" aria-label="Фотографии товара">
            <div className="flex items-center justify-between"><h3 className="text-sm font-medium">Фотографии</h3><span className="text-xs text-muted-foreground">{photos.length + files.length} / {MAX_PHOTOS}</span></div>
            {photos.length > 0 && <p className="text-xs text-muted-foreground">Удаление фото и выбор главного применяются сразу.</p>}
            {photos.length > 0 && <div className="grid grid-cols-3 gap-3">{photos.map((photo, index) => <div key={photo.id} className="min-w-0 overflow-hidden rounded-xl border bg-card">
              <img src={imageSrc(photo.url)} alt={`${form.name}, фото ${index + 1}`} className="aspect-square w-full object-contain p-2" />
              <div className="space-y-1 border-t p-2">
                <button type="button" className="flex w-full items-center justify-center gap-1 py-1 text-[11px] text-primary disabled:opacity-50" disabled={busy || index === 0} onClick={() => void photoAction(photo.id, false)}><Star className={`h-3 w-3 ${index === 0 ? 'fill-current' : ''}`} />{index === 0 ? 'Главное фото' : 'Сделать главным'}</button>
                {confirmation === photo.id ? <div className="flex flex-wrap justify-center gap-1"><button type="button" className="text-[11px] text-destructive" onClick={() => void photoAction(photo.id, true)}>Удалить?</button><button type="button" className="text-[11px]" onClick={() => setConfirmation(undefined)}>Отмена</button></div> : <button type="button" className="flex w-full items-center justify-center gap-1 py-1 text-[11px] text-muted-foreground" onClick={() => setConfirmation(photo.id)}><Trash2 className="h-3 w-3" />Удалить</button>}
              </div>
            </div>)}</div>}
            {slots > 0 && <label className="relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed bg-secondary/30 p-6 text-center hover:border-primary/40">
              <ImagePlus className="h-6 w-6 text-primary/70" /><span className="text-sm">Выбрать фотографии</span><span className="text-xs text-muted-foreground">JPEG, PNG, WebP, GIF · до 10 МБ · ещё {slots} шт.</span>
              <input key={fileKey} aria-label="Загрузить фотографии" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={e => {
                const picked = Array.from(e.target.files ?? []);
                try { validatePhotos(picked, slots); setFiles(picked); setError(''); }
                catch (err) { setFiles([]); setFileKey(k => k + 1); setError(err instanceof Error ? err.message : 'Проверьте файлы'); }
              }} />
            </label>}
            {files.length > 0 && <div className="rounded-lg bg-secondary/50 p-3 text-xs"><p className="mb-2 flex items-center gap-2"><Camera className="h-4 w-4" />Загрузятся после сохранения:</p>{files.map(f => <p key={f.name + f.size} className="truncate py-0.5">{f.name}</p>)}<button type="button" className="mt-2 text-primary underline" onClick={() => { setFiles([]); setFileKey(k => k + 1); }}>Очистить выбор</button></div>}
          </section>
          <div className="space-y-3 rounded-xl bg-secondary/50 p-4">
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 accent-primary" checked={form.isNew} onChange={e => update('isNew', e.target.checked)} /><span><span className="block text-sm">Новое поступление</span><span className="text-xs text-muted-foreground">Показывать в новых поступлениях и отмечать лентой NEW</span></span></label>
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 accent-primary" checked={form.isActive} onChange={e => update('isActive', e.target.checked)} /><span><span className="block text-sm">Показывать на витрине</span><span className="text-xs text-muted-foreground">Скрытый аромат доступен только в панели управления</span></span></label>
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 accent-primary" checked={form.featured} onChange={e => update('featured', e.target.checked)} /><span><span className="block text-sm">Избранная коллекция</span><span className="text-xs text-muted-foreground">На главной показываются первые 6 активных избранных</span></span></label>
          </div>
        </fieldset>
        {error && <p role="alert" className="mx-6 mb-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-card px-6 py-4"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Отмена</Button><Button disabled={busy} type="submit">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{busy ? 'Сохраняем…' : 'Сохранить аромат'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
