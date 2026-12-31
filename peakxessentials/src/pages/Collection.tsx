import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Currency } from '../types/product'
import { categories, products as demoProducts } from '../data/products'
import { ProductCard } from '../components/ProductCard'
import { getProducts } from '../services/api'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Product } from '../types/product'

interface CollectionProps {
  currency: Currency
}
export function Collection({ currency }: CollectionProps) {
  const { category = '' } = useParams()
  const [items, setItems] = useState<Product[]>(
    demoProducts.filter((product) => product.category.toLowerCase() === category.toLowerCase()),
  )
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    void getProducts({ category })
      .then((products) => {
        if (active) setItems(products)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [category])
  const name = categories.find((item) => item.toLowerCase() === category.toLowerCase()) ?? category
  return (
    <main className="collection-page container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{name}</span>
      </div>
      <div className="collection-heading">
        <span className="eyebrow">
          <i className="tiny-line" /> A CONSIDERED COLLECTION
        </span>
        <h1>
          {name}
          <em> edit.</em>
        </h1>
        <p>A few thoughtful finds to make the everyday feel a little more special.</p>
      </div>
      <div className="collection-meta">
        <span>{items.length.toString().padStart(2, '0')} FINDS</span>
        <Link to="/">
          Back to the edit <ArrowLeft size={14} />
        </Link>
      </div>
      {items.length ? (
        <div className="product-grid collection-grid">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} currency={currency} />
          ))}
        </div>
      ) : (
        <div className="empty-collection">
          <p>We’re still gathering good things for this collection.</p>
          <Link className="button-dark" to="/">
            Back to all finds <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </main>
  )
}
import { useEffect, useState } from 'react'
