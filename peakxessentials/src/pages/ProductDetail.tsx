import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ShieldCheck, Star, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { Currency } from '../types/product'
import { products as demoProducts } from '../data/products'
import { ProductActionButton } from '../components/ProductActionButton'
import { ProductCard } from '../components/ProductCard'
import { getProductBySlug } from '../services/api'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Product } from '../types/product'

interface ProductDetailProps {
  currency: Currency
}
const formatPrice = (price: number, currency: Currency) =>
  new Intl.NumberFormat(currency === 'KES' ? 'en-KE' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(currency === 'USD' ? price / 130 : price)
export function ProductDetail({ currency }: ProductDetailProps) {
  const { slug } = useParams()
  const [remoteResult, setRemoteResult] = useState<{
    slug: string
    product: Product
    related: Product[]
  } | null>(null)
  const [activeImage, setActiveImage] = useState(0)
  const localProduct = demoProducts.find((item) => item.slug === slug)
  const remote = remoteResult?.slug === slug ? remoteResult : null
  const product = remote?.product ?? localProduct
  const related =
    remote?.related ??
    demoProducts
      .filter((item) => item.category === localProduct?.category && item.slug !== slug)
      .slice(0, 3)
  useEffect(() => {
    if (!isSupabaseConfigured || !slug) return
    let active = true
    void getProductBySlug(slug)
      .then((result) => {
        if (!active || !result) return
        setRemoteResult({ slug, product: result, related: result.relatedProducts })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [slug])
  const imageIndex = product?.images[activeImage] ? activeImage : 0
  if (!product)
    return (
      <main className="not-found container">
        <span className="eyebrow">A LITTLE DETOUR</span>
        <h1>
          That find is
          <br />
          <em>hard to find.</em>
        </h1>
        <p>This product may have moved along. Take a look at the rest of the edit.</p>
        <Link to="/" className="button-dark">
          Back to the edit <ArrowRight size={16} />
        </Link>
      </main>
    )
  return (
    <main className="detail-page container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.category.toLowerCase()}`}>{product.category}</Link>
        <span>/</span>
        <span>{product.title}</span>
      </div>
      <div className="detail-layout">
        <div className="gallery">
          <div className="gallery-main">
            <img src={product.images[imageIndex] ?? product.images[0]} alt={product.title} />
            <span className="gallery-index">
              0{imageIndex + 1} / 0{product.images.length}
            </span>
          </div>
          <div className="gallery-thumbs">
            {product.images.map((image, index) => (
              <button
                type="button"
                key={image}
                className={imageIndex === index ? 'selected' : ''}
                onClick={() => setActiveImage(index)}
                aria-label={`Show product image ${index + 1}`}
                aria-pressed={imageIndex === index}
              >
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        </div>
        <div className="detail-info">
          <span className="eyebrow">
            <i className="tiny-line" /> {product.category.toUpperCase()} · THE EVERYDAY EDIT
          </span>
          <h1>{product.title}</h1>
          <p className="detail-short">{product.shortDescription}</p>
          <div className="detail-rating">
            <span>
              <Star size={14} fill="currentColor" strokeWidth={0} /> {product.rating.toFixed(1)}
            </span>
            <span className="review-count">{product.reviewCount} thoughtful reviews</span>
          </div>
          <div className="detail-prices">
            <strong>{formatPrice(product.price, currency)}</strong>
            {product.compareAtPrice && (
              <>
                <del>{formatPrice(product.compareAtPrice, currency)}</del>
                <span className="save-label">
                  Save {Math.round((1 - product.price / product.compareAtPrice) * 100)}%
                </span>
              </>
            )}
          </div>
          <p className="detail-currency-note">
            Price shown in {currency}. Final price and availability are confirmed by the retailer.
          </p>
          <ProductActionButton product={product} className="detail-action" />
          <div className="retailer-note">
            <ArrowUpRight size={14} /> You’ll finish your purchase securely at{' '}
            {product.merchantName}.
          </div>
          <div className="trust-list">
            <div>
              <ShieldCheck size={17} />
              <span>
                Curated with care<small>We choose what we’d use ourselves.</small>
              </span>
            </div>
            <div>
              <Truck size={17} />
              <span>
                Handled by the retailer<small>Shipping and returns managed at checkout.</small>
              </span>
            </div>
            <div>
              <Check size={17} />
              <span>
                Clear, honest recommendations
                <small>
                  See our <Link to="/disclosure">affiliate disclosure</Link>.
                </small>
              </span>
            </div>
          </div>
          <div className="detail-description">
            <h2>A little more about it</h2>
            <p>{product.fullDescription}</p>
          </div>
          <div className="detail-tags">
            <span className="eyebrow">GOOD TO KNOW</span>
            <div>
              {product.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <i className="tiny-line" /> MORE TO LOVE
              </span>
              <h2>
                From the same <em>edit.</em>
              </h2>
            </div>
            <Link to={`/category/${product.category.toLowerCase()}`} className="text-link">
              See all {product.category.toLowerCase()} <ArrowRight size={15} />
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} currency={currency} />
            ))}
          </div>
          <Link to="/" className="back-link detail-back">
            <ArrowLeft size={15} /> Back to all finds
          </Link>
        </section>
      )}
    </main>
  )
}
