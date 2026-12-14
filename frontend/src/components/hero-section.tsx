import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from './ui/button'

export function HeroSection() {
  return (
    <section className="storefront-hero" aria-labelledby="storefront-hero-title">
      <div className="storefront-hero__shelves" aria-hidden="true" />
      {/* Декор: арки и силуэты флаконов, вырезанные через clip-path */}
      <div className="storefront-hero__decor storefront-hero__decor--left" aria-hidden="true">
        <span className="hero-arch"><span className="hero-bottle hero-bottle--classic" /></span>
        <span className="hero-spark hero-spark--a" />
        <span className="hero-spark hero-spark--b" />
      </div>
      <div className="storefront-hero__decor storefront-hero__decor--right" aria-hidden="true">
        <span className="hero-arch"><span className="hero-bottle hero-bottle--facet" /></span>
        <span className="hero-spark hero-spark--c" />
      </div>
      <div className="storefront-hero__content">
        <p className="storefront-hero__eyebrow">Оригинальные ароматы</p>
        <h1 id="storefront-hero-title" className="storefront-hero__title">
          <span>Dejavue</span>
          <em>Parfume</em>
        </h1>
        <p className="storefront-hero__description">
          Каждый аромат рассказывает историю.<br />
          Найдите тот, который станет вашей.
        </p>
        <Button asChild size="lg" className="storefront-hero__cta">
          <Link to="/categories">Смотреть коллекцию <ArrowRight className="ml-2 h-4 w-4" /></Link>
        </Button>
        <p className="storefront-hero__note">Искусство парфюмерии. Теперь и в Грозном.</p>
      </div>
    </section>
  )
}
