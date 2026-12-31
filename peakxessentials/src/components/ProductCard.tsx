import { ArrowUpRight, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product, Currency } from '../types/product'
import { ProductActionButton } from './ProductActionButton'

interface ProductCardProps {
  product: Product
  currency: Currency
}
const formatPrice = (price: number, currency: Currency) =>
  new Intl.NumberFormat(currency === 'KES' ? 'en-KE' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(currency === 'USD' ? price / 130 : price)

export function ProductCard({ product, currency }: ProductCardProps) {
  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0
  return (
    <article className="product-card">
      <Link
        className="product-image-wrap"
        to={`/product/${product.slug}`}
        aria-label={`View ${product.title}`}
      >
        <img className="product-image" src={product.images[0]} alt={product.title} loading="lazy" />
        {product.images[1] && (
          <img className="product-image-hover" src={product.images[1]} alt="" loading="lazy" />
        )}
        {discount > 0 && <span className="deal-badge">-{discount}%</span>}
        <span className="image-arrow" aria-hidden="true">
          <ArrowUpRight size={18} />
        </span>
      </Link>
      <div className="product-card-copy">
        <div className="product-card-top">
          <span className="eyebrow">{product.category}</span>
          <span className="merchant-label">At {product.merchantName}</span>
        </div>
        <Link to={`/product/${product.slug}`} className="product-title">
          {product.title}
        </Link>
        <p className="product-description">{product.shortDescription}</p>
        <div className="rating-line">
          <Star size={13} fill="currentColor" strokeWidth={0} />
          <span>{product.rating.toFixed(1)}</span>
          <span className="review-count">({product.reviewCount})</span>
        </div>
        <div className="product-price-row">
          <div className="prices">
            <span className="price">{formatPrice(product.price, currency)}</span>
            {product.compareAtPrice && (
              <span className="compare-price">{formatPrice(product.compareAtPrice, currency)}</span>
            )}
          </div>
          <ProductActionButton product={product} className="card-action" />
        </div>
      </div>
    </article>
  )
}
