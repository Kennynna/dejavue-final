import { ReactNode } from 'react'
import { Navbar } from './navbar'
import { Footer } from './footer'
import { useLocation } from 'react-router-dom'
import './storefront.css'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation()
  if (pathname.replace(/\/+$/, '') === '/admin') return <>{children}</>

  return (
    <div className="storefront-shell min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

