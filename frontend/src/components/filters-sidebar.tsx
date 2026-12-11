import { useId, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/catalogRepository';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { volumeFilters } from '../lib/data';

interface FiltersSidebarProps {
  selectedGenders: string[];
  setSelectedGenders: (genders: string[]) => void;
  selectedBrands: string[];
  setSelectedBrands: (brands: string[]) => void;
  selectedVolume: string;
  setSelectedVolume: (volume: string) => void;
  sale: boolean;
  setSale: (value: boolean) => void;
  isNew: boolean;
  setIsNew: (value: boolean) => void;
  isMobile?: boolean;
}

const genderLabels: Record<string, string> = { male: 'Мужской', female: 'Женский', unisex: 'Унисекс' };

function FilterGroup({ title, count = 0, children }: { title: string; count?: number; children: ReactNode }) {
  const headingId = useId();
  return <section className="filter-group" aria-labelledby={headingId}>
    <h3 id={headingId} className="filter-group__title">{title}<span className="filter-group__count" aria-label={count ? `Выбрано: ${count}` : undefined}>{count || ''}</span></h3>
    {children}
  </section>;
}

function FilterCheckbox({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: () => void }) {
  return <div className="filter-option" data-selected={checked || undefined}>
    <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
    <Label htmlFor={id}>{label}</Label>
  </div>;
}

export function FiltersSidebar({
  selectedGenders, setSelectedGenders, selectedBrands, setSelectedBrands,
  selectedVolume, setSelectedVolume, sale, setSale, isNew, setIsNew, isMobile,
}: FiltersSidebarProps) {
  const id = useId();
  const brandsQuery = useQuery({
    queryKey: ['brands'],
    queryFn: async () => (await apiRequest<{ data: string[] }>('/products/brands')).data,
    staleTime: 60_000,
  });
  const brands = brandsQuery.data ?? [];
  const toggleGender = (gender: string) => setSelectedGenders(selectedGenders.includes(gender)
    ? selectedGenders.filter(value => value !== gender) : [...selectedGenders, gender]);
  const toggleBrand = (brand: string) => setSelectedBrands(selectedBrands.includes(brand)
    ? selectedBrands.filter(value => value !== brand) : [...selectedBrands, brand]);

  return <div className="catalog-filters">
    <div className="catalog-filters__heading"><p>Подобрать аромат</p><h2>{isMobile ? 'Фильтры' : 'Ваша коллекция'}</h2></div>
    <FilterGroup title="Коллекция" count={Number(sale) + Number(isNew)}>
      <FilterCheckbox id={`${id}-sale`} label="Акция" checked={sale} onChange={() => setSale(!sale)} />
      <FilterCheckbox id={`${id}-new`} label="Новое поступление" checked={isNew} onChange={() => setIsNew(!isNew)} />
    </FilterGroup>
    <FilterGroup title="Пол" count={selectedGenders.length}>
      {Object.entries(genderLabels).map(([gender, label]) => <FilterCheckbox key={gender} id={`${id}-gender-${gender}`} label={label} checked={selectedGenders.includes(gender)} onChange={() => toggleGender(gender)} />)}
    </FilterGroup>
    <FilterGroup title="Бренд" count={selectedBrands.length}>
      <div className="filter-options--brands">
        {brandsQuery.isPending ? <p className="filter-note" role="status">Загрузка брендов…</p> : brandsQuery.isError ? <p className="filter-note" role="alert">Не удалось загрузить бренды. <button type="button" className="underline" onClick={() => void brandsQuery.refetch()}>Повторить</button></p>
          : brands.map(brand => <FilterCheckbox key={brand} id={`${id}-brand-${brand}`} label={brand.toUpperCase()} checked={selectedBrands.includes(brand)} onChange={() => toggleBrand(brand)} />)}
      </div>
    </FilterGroup>
    <FilterGroup title="Объём" count={Number(selectedVolume !== 'all')}>
      <RadioGroup value={selectedVolume} onValueChange={setSelectedVolume} className="filter-radio-group">
        {volumeFilters.map(volume => <div key={volume.value} className="filter-option" data-selected={selectedVolume === volume.value || undefined}>
          <RadioGroupItem id={`${id}-volume-${volume.value}`} value={volume.value} />
          <Label htmlFor={`${id}-volume-${volume.value}`}>{volume.label}</Label>
        </div>)}
      </RadioGroup>
    </FilterGroup>
  </div>;
}
