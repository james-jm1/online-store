export type Currency = 'KES' | 'USD'
export type FulfillmentType = 'affiliate' | 'dropship'

export interface Product {
  id: string
  slug: string
  title: string
  shortDescription: string
  fullDescription: string
  price: number
  compareAtPrice?: number
  currency: Currency
  images: string[]
  category: string
  tags: string[]
  rating: number
  reviewCount: number
  featured?: boolean
  fulfillmentType: FulfillmentType
  affiliateUrl?: string
  merchantName?: string
  inStock?: boolean
  supplierSku?: string
}
