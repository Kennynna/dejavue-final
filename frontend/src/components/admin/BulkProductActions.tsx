import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getPercentageSalePrice } from '@/lib/productPricing';
import type { BulkProductAction, BulkProductResult } from '@/lib/productBulk';
import { money, type AdminProduct } from './catalog';

export type ApplyBulkAction = (ids: number[], action: BulkProductAction, percent?: number) => Promise<BulkProductResult>;
const labels: Record<BulkProductAction, string> = {
  hide: 'Скрыть из каталога', publish: 'Опубликовать в каталоге',
  'remove-sale': 'Снять скидки', unfeature: 'Убрать из популярных', discount: 'Установить скидку, %',
};
interface Review { products: AdminProduct[]; action: BulkProductAction; percent?: number }

export default function BulkProductActions({ products, busy, onApply, onClear, onApplied }: {
  products: AdminProduct[]; busy: boolean; onApply: ApplyBulkAction; onClear: () => void; onApplied: () => void;
}) {
  const [action, setAction] = useState<BulkProductAction>('hide');
  const [percent, setPercent] = useState('15');
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState('');
  const validPercent = Number.isInteger(Number(percent)) && Number(percent) >= 1 && Number(percent) <= 99;
  const invalidPrices = review?.action === 'discount' ? review.products.filter(product => getPercentageSalePrice(product.price, review.percent!) === null) : [];

  async function apply() {
    if (!review || busy || invalidPrices.length) return;
    setError('');
    try {
      await onApply(review.products.map(product => product.id), review.action, review.percent);
      setReview(null); onApplied();
    } catch (e) { setError(e instanceof Error ? e.message : 'Не удалось применить действие.'); }
  }

  if (!products.length && !review) return null;
  return <>
    <div className="flex flex-wrap items-center gap-3 border-b bg-primary/5 p-4" aria-label="Массовые действия">
      <p className="mr-auto text-xs font-medium" role="status">Выбрано: {products.length}</p>
      <select className="admin-select w-auto" aria-label="Массовое действие" disabled={busy} value={action} onChange={event => setAction(event.target.value as BulkProductAction)}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      {action === 'discount' && <label className="flex items-center gap-2 text-xs"><Input className="w-20" type="number" min={1} max={99} step={1} aria-label="Процент массовой скидки" disabled={busy} value={percent} onChange={event => setPercent(event.target.value)} />%</label>}
      <Button size="sm" disabled={busy || (action === 'discount' && !validPercent)} onClick={() => { setError(''); setReview({ products: [...products], action, ...(action === 'discount' ? { percent: Number(percent) } : {}) }); }}>Применить к выбранным</Button>
      <Button variant="ghost" size="sm" disabled={busy} onClick={onClear}>Снять выделение</Button>
    </div>
    <Dialog open={review !== null} onOpenChange={open => { if (!open && !busy) setReview(null); }}>
      <DialogContent className="admin-workspace max-h-[90dvh] overflow-y-auto sm:max-w-xl" showCloseButton={!busy}>
        <DialogHeader className="text-left"><DialogTitle className="admin-heading text-3xl">{review ? labels[review.action] : 'Массовое действие'}</DialogTitle><DialogDescription>Изменятся только выбранные товары: {review?.products.length}. Действие применяется ко всей группе одной операцией.</DialogDescription></DialogHeader>
        {review?.action === 'discount' && <p className="text-xs leading-6 text-muted-foreground">Скидка {review.percent}% рассчитывается от основной цены и заменяет существующую. Новая цена округляется вниз до целого рубля. Сервер повторно проверит актуальные цены перед сохранением.</p>}
        {review?.action === 'remove-sale' && <p className="text-xs leading-6 text-muted-foreground">Акционные цены будут удалены. На витрине и в корзине будет использоваться основная цена.</p>}
        {review?.action === 'hide' && <p className="text-xs leading-6 text-muted-foreground">Товары исчезнут из каталога и подборок главной. Они сохранятся в админке, где их можно опубликовать снова.</p>}
        {review?.action === 'unfeature' && <p className="text-xs leading-6 text-muted-foreground">Товары будут убраны из блока «Популярные ароматы». Их видимость в каталоге не изменится.</p>}
        <div className="max-h-64 overflow-auto rounded-lg border"><table className="w-full text-left text-xs"><thead className="bg-secondary/40"><tr><th className="px-3 py-3 font-medium">Аромат</th><th className="px-3 py-3 text-right font-medium">Основная цена</th>{review?.action === 'discount' && <th className="px-3 py-3 text-right font-medium">Новая цена</th>}</tr></thead><tbody className="divide-y">{review?.products.map(product => <tr key={product.id}><td className="px-3 py-3"><span className="block text-[10px] text-muted-foreground">{product.brand} · №{product.id}</span>{product.name}</td><td className="whitespace-nowrap px-3 py-3 text-right">{money(product.price)}</td>{review.action === 'discount' && <td className="whitespace-nowrap px-3 py-3 text-right text-primary">{getPercentageSalePrice(product.price, review.percent!) === null ? 'Нельзя применить' : money(getPercentageSalePrice(product.price, review.percent!)!)}</td>}</tr>)}</tbody></table></div>
        {invalidPrices.length > 0 && <p role="alert" className="text-xs text-destructive">Для {invalidPrices.length} товаров новая цена получается нулевой или некорректной. Уберите их из выбора или измените процент. Изменения не будут применены.</p>}
        {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3"><Button variant="outline" disabled={busy} onClick={() => setReview(null)}>Отмена</Button><Button disabled={busy || invalidPrices.length > 0} onClick={() => void apply()}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? 'Применяем…' : 'Подтвердить изменения'}</Button></div>
      </DialogContent>
    </Dialog>
  </>;
}
