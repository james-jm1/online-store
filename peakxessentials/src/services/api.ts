import type { Product, Currency } from '../types/product'
import { products as localProducts } from '../data/products'
import { requireSupabase } from '../lib/supabase'

export interface ProductRow {
  id: string
  slug: string
  title: string
  subtitle: string | null
  category: string
  retailer: string
  affiliate_url: string
  price_kes: number
  original_price_kes: number | null
  price_usd: number | null
  discount_percent: number
  rating: number
  review_count: number
  description: string
  tags: string[]
  image_urls: string[]
  is_featured: boolean
  last_price_checked_at: string | null
  created_at: string
}

export interface BlogRow {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  cover_image: string | null
  author: string
  related_product_ids: string[]
  is_published: boolean
  published_at: string | null
  created_at: string
}

export interface ProductWithRelated extends Product {
  relatedProducts: Product[]
  subtitle: string
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.subtitle ?? row.description.slice(0, 120),
    fullDescription: row.description,
    price: row.price_kes,
    ...(row.original_price_kes !== null ? { compareAtPrice: row.original_price_kes } : {}),
    currency: 'KES',
    images: row.image_urls,
    category: row.category,
    tags: row.tags,
    rating: row.rating,
    reviewCount: row.review_count,
    featured: row.is_featured,
    fulfillmentType: 'affiliate',
    affiliateUrl: row.affiliate_url,
    merchantName: row.retailer,
  }
}

function localByCategory(category?: string): Product[] {
  return category
    ? localProducts.filter((product) => product.category.toLowerCase() === category.toLowerCase())
    : localProducts
}

export async function getProducts(
  options: { category?: string; search?: string } = {},
): Promise<Product[]> {
  const { category, search } = options
  const client = requireSupabase()
  let query = client.from('products').select('*').order('created_at', { ascending: false })
  if (category) query = query.ilike('category', category)
  if (search?.trim())
    query = query.or(
      `title.ilike.%${search.trim()}%,subtitle.ilike.%${search.trim()}%,category.ilike.%${search.trim()}%`,
    )
  const { data, error } = await query
  if (error) throw error
  return ((data ?? []) as ProductRow[]).map(toProduct)
}

export async function getProductBySlug(slug: string): Promise<ProductWithRelated | null> {
  const client = requireSupabase()
  const { data, error } = await client.from('products').select('*').eq('slug', slug).maybeSingle()
  if (error) throw error
  if (!data) return null
  const row = data as ProductRow
  const { data: relatedData, error: relatedError } = await client
    .from('products')
    .select('*')
    .ilike('category', row.category)
    .neq('id', row.id)
    .limit(4)
  if (relatedError) throw relatedError
  return {
    ...toProduct(row),
    subtitle: row.subtitle ?? '',
    relatedProducts: ((relatedData ?? []) as ProductRow[]).map(toProduct),
  }
}

export async function getBlogs(): Promise<BlogRow[]> {
  const { data, error } = await requireSupabase()
    .from('blogs')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as BlogRow[]
}

export async function getBlogBySlug(slug: string): Promise<BlogRow | null> {
  const { data, error } = await requireSupabase()
    .from('blogs')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()
  if (error) throw error
  return (data as BlogRow | null) ?? null
}

export async function getUserWishlist(): Promise<Product[]> {
  const client = requireSupabase()
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!authData.user) throw new Error('Sign in to view your wishlist.')
  const { data, error } = await client
    .from('wishlists')
    .select('product:products(*)')
    .eq('user_id', authData.user.id)
  if (error) throw error
  return (data ?? []).flatMap((item) =>
    item.product ? [toProduct(item.product as unknown as ProductRow)] : [],
  )
}

export async function toggleWishlist(productId: string): Promise<boolean> {
  const client = requireSupabase()
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  const user = authData.user
  if (!user) throw new Error('Sign in to save products to your wishlist.')
  const { data, error } = await client
    .from('wishlists')
    .select('id')
    .eq('user_id', user.id)
    .eq('product_id', productId)
    .maybeSingle()
  if (error) throw error
  if (data) {
    const { error: deleteError } = await client.from('wishlists').delete().eq('id', data.id)
    if (deleteError) throw deleteError
    return false
  }
  const { error: insertError } = await client
    .from('wishlists')
    .insert({ user_id: user.id, product_id: productId })
  if (insertError) throw insertError
  return true
}

export interface ReviewRow {
  id: string
  user_id: string
  product_id: string
  rating: number
  comment: string
  created_at: string
}
export async function getProductReviews(productId: string): Promise<ReviewRow[]> {
  const { data, error } = await requireSupabase()
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as ReviewRow[]
}

export async function submitReview(
  productId: string,
  rating: number,
  comment: string,
): Promise<ReviewRow> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    throw new Error('Rating must be a whole number from 1 to 5.')
  const text = comment.trim()
  if (!text || text.length > 3000) throw new Error('Review must contain 1 to 3000 characters.')
  const client = requireSupabase()
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!authData.user) throw new Error('Sign in to submit a review.')
  const { data, error } = await client
    .from('reviews')
    .upsert(
      { user_id: authData.user.id, product_id: productId, rating, comment: text },
      { onConflict: 'user_id,product_id' },
    )
    .select('*')
    .single()
  if (error) throw error
  return data as ReviewRow
}

export async function subscribeEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))
    throw new Error('Enter a valid email address.')
  const { error } = await requireSupabase()
    .from('subscribers')
    .upsert({ email: normalized, is_active: true }, { onConflict: 'email', ignoreDuplicates: true })
  if (error) throw error
}

export const formatProductPrice = (product: Product, currency: Currency): number =>
  currency === 'USD' ? product.price / 130 : product.price

// Local catalog helper used while the Supabase env vars are not configured.
export const getLocalProducts = localByCategory
