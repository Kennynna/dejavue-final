import { motion } from "framer-motion";
import { ProductCard } from "./product-card";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, getProductsPage, type ProductsPageResponse } from "@/lib/catalogRepository";
import type { IProduct } from "@/types";
import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { ArrowUpRight } from 'lucide-react';

type Collection = 'featured' | 'sale' | 'new';
const collections = {
  featured: { title: 'Популярные ароматы', eyebrow: 'Выбор Dejavue', description: 'Наши самые любимые духи, тщательно отобранные для истинных ценителей.', href: '/categories' },
  sale: { title: 'Акции', eyebrow: 'Особенное предложение', description: 'Любимые ароматы. Ещё один повод выбрать свой.', href: '/categories?sale=true' },
  new: { title: 'Новое поступление', eyebrow: 'Новое в коллекции', description: 'Новые истории в нашей коллекции. Найдите аромат для нового впечатления.', href: '/categories?new=true' },
} as const;

export function FeaturedProducts({ collection = 'featured' }: { collection?: Collection }) {
  const config = collections[collection];
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", collection],
    queryFn: () => collection === 'new' ? getProductsPage(1, 6, { new: true }) : apiRequest<ProductsPageResponse>(`/products/${collection}`),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const featured: IProduct[] = data?.data ?? [];

  if (isLoading || error) {
    return (
      <section className="collection-section py-12 sm:py-16 lg:py-20" aria-label={config.title}>
        <div className="mx-auto max-w-7xl px-4 text-center text-muted-foreground sm:px-6 lg:px-8">
          {error
            ? `Не удалось загрузить раздел «${config.title}». Попробуйте обновить страницу.`
            : `Загрузка раздела «${config.title}»…`}
        </div>
      </section>
    );
  }
  if (collection !== 'featured' && !featured.length) return null;

  return (
    <section className="collection-section py-12 sm:py-16 lg:py-20" aria-labelledby={`collection-${collection}-title`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="collection-heading text-center"
        >
          <p className="collection-eyebrow"><span aria-hidden="true" />{config.eyebrow}<span aria-hidden="true" /></p>
          <div className="collection-title-shadow">
            <div className="collection-title-frame">
              <h2 id={`collection-${collection}-title`} className="collection-title"><span>{config.title}</span></h2>
            </div>
          </div>
          <p className="collection-description mx-auto mt-5 max-w-xl px-2 text-sm sm:text-base">
            {config.description}
          </p>
        </motion.div>

        <div className="collection-products" data-count={featured.length}>
          {featured.length > 0 &&
            featured.map((perfume, index) => (
              <motion.div
                key={perfume.id}
                className="collection-products__item"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <ProductCard perfume={perfume} />
              </motion.div>
            ))}
        </div>
        {collection !== 'featured' && <div className="mt-8 text-center"><Button asChild variant="outline" className="collection-view-all px-8"><Link to={config.href}>Посмотреть все <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link></Button></div>}
      </div>
    </section>
  );
}
