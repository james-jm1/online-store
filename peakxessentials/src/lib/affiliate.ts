import type { Product } from '../types/product'

/** Lightweight hook point for analytics. Replace the console call with your analytics provider. */
export function trackAffiliateClick(product: Product): void {
  window.dispatchEvent(
    new CustomEvent('affiliate-click', {
      detail: { productId: product.id, slug: product.slug, merchant: product.merchantName },
    }),
  )
}
