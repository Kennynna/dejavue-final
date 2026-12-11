import { ArrowUpRight, Camera, Check, Eye, EyeOff, Package, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { imageSrc } from '@/lib/catalogRepository';
import { genderLabels, type AdminProduct } from './catalog';
import { ProductPrice } from '@/components/product-price';

interface Props {
  products: AdminProduct[];
  onCatalog: () => void;
  onFeatured: () => void;
  onEdit: (product: AdminProduct) => void;
}

export default function AdminOverview({ products, onCatalog, onFeatured, onEdit }: Props) {
  const active = products.filter(p => p.isActive);
  const featured = products.filter(p => p.featured && p.isActive).slice(0, 6);
  const needsAttention = products.filter(p => !p.images.length || !p.description.trim());
  const stats = [
    { label: 'Всего ароматов', value: products.length, note: 'В вашем каталоге', icon: Package },
    { label: 'На витрине', value: active.length, note: 'Доступны покупателям', icon: Eye },
    { label: 'В избранном', value: products.filter(p => p.featured).length, note: 'До 6 на главной странице', icon: Sparkles },
    { label: 'Скрытые', value: products.length - active.length, note: 'Видны только вам', icon: EyeOff },
  ];
  return <div className="space-y-7">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, value, note, icon: Icon }) => <article key={label} className="admin-panel p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground"><span>{label}</span><Icon className="h-4 w-4 text-primary/70" /></div>
        <p className="my-3 font-serif text-4xl text-primary sm:text-5xl">{value}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </article>)}
    </div>
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <section className="admin-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5 sm:p-6">
          <div><p className="admin-eyebrow">Ваша витрина</p><h2 className="admin-heading mt-1 text-2xl">Избранная коллекция</h2></div>
          <Button variant="ghost" onClick={onFeatured}>Управлять <ArrowUpRight className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 sm:p-6">
          {featured.map(product => <button key={product.id} onClick={() => onEdit(product)} className="group min-w-0 text-left">
            <div className="mb-3 aspect-square overflow-hidden rounded-xl bg-secondary/60"><img src={imageSrc(product.images[0])} alt={product.name} className="h-full w-full object-contain p-3 transition-transform group-hover:scale-105" /></div>
            <p className="truncate text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{product.brand}</p>
            <p className="mt-1 truncate font-serif text-xl">{product.name}</p>
            <ProductPrice product={product} className="mt-1 text-xs" />
          </button>)}
          {featured.length === 0 && <div className="col-span-full py-10 text-center"><Sparkles className="mx-auto mb-3 h-7 w-7 text-accent" /><p>Выберите ароматы для главной страницы</p><Button variant="link" onClick={onFeatured}>Собрать коллекцию</Button></div>}
        </div>
      </section>
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6">
          <p className="admin-eyebrow">Ассортимент</p><h2 className="admin-heading mt-1 text-2xl">Для каждого — свой аромат</h2>
          <p className="mt-2 text-xs text-muted-foreground">Распределение товаров на витрине</p>
          <div className="mt-6 space-y-5">{['female', 'male', 'unisex'].map(gender => {
            const count = active.filter(p => p.gender === gender).length;
            return <div key={gender}><div className="mb-2 flex justify-between text-sm"><span>{genderLabels[gender]}</span><span className="text-muted-foreground">{count}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className={`h-full rounded-full ${gender === 'female' ? 'bg-primary' : gender === 'male' ? 'bg-accent' : 'bg-primary/40'}`} style={{ width: `${active.length ? count / active.length * 100 : 0}%` }} /></div></div>;
          })}</div>
          <Button variant="link" className="mt-5 px-0" onClick={onCatalog}>Открыть каталог <ArrowUpRight className="h-4 w-4" /></Button>
        </section>
        <section className="rounded-2xl border border-primary/10 bg-primary/[0.04] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-primary">{needsAttention.length ? <Camera className="h-4 w-4" /> : <Check className="h-4 w-4" />}<h2 className="text-sm font-medium">{needsAttention.length ? 'Внимание к деталям' : 'Каталог оформлен'}</h2></div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{needsAttention.length ? `Товаров без фото или описания: ${needsAttention.length}. Заполненные карточки помогают покупателю сделать выбор.` : products.length ? 'У каждого аромата есть фотография и описание.' : 'Добавьте первый аромат, чтобы наполнить витрину.'}</p>
          {needsAttention.slice(0, 3).map(p => <button key={p.id} onClick={() => onEdit(p)} className="mt-3 flex w-full items-center justify-between gap-2 text-left text-xs text-primary"><span className="truncate">{p.brand} · {p.name}</span><ArrowUpRight className="h-4 w-4 shrink-0" /></button>)}
        </section>
      </div>
    </div>
  </div>;
}
