import { HeroSection } from '../components/hero-section'
import { FeaturedProducts } from '../components/featured-products'
import { AdvantagesSection } from '../components/advantages-section'
import { AboutSection } from '../components/about-section'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Button } from '../components/ui/button'

export default function HomePage() {
  return (
    <div className="storefront-home">
      <HeroSection />
      <FeaturedProducts collection="sale" />
      <FeaturedProducts collection="new" />
      <FeaturedProducts />
      <AboutSection />
      <AdvantagesSection />
      <section className="storefront-catalog-finale" aria-label="Вся коллекция ароматов">
        <p className="collection-eyebrow">Ваша история продолжается</p>
        <h2>Осталось найти свой аромат</h2>
        <Button asChild size="lg" className="storefront-catalog-finale__button">
          <Link to="/categories">Посмотреть все ароматы <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </Button>
      </section>
    </div>
  )
}

