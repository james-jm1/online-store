import { ArrowUpRight, ShoppingBag } from 'lucide-react'
import type { Product } from '../types/product'
import { trackAffiliateClick } from '../lib/affiliate'

interface ProductActionButtonProps {
  product: Product
  className?: string
}

export function ProductActionButton({ product, className = '' }: ProductActionButtonProps) {
  const base = `action-button ${className}`
  if (product.fulfillmentType === 'affiliate' && product.affiliateUrl) {
    return (
      <a
        className={base}
        href={product.affiliateUrl}
        target="_blank"
        rel="nofollow sponsored noopener"
        onClick={() => trackAffiliateClick(product)}
      >
        Buy on {product.merchantName ?? 'merchant'} <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    )
  }
  return (
    <button className={base} type="button" disabled={product.inStock === false}>
      <ShoppingBag size={17} aria-hidden="true" />{' '}
      {product.inStock === false ? 'Sold out' : 'Add to cart'}
    </button>
  )
}
