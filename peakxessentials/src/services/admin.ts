import { requireSupabase } from '../lib/supabase'
import type { BlogRow, ProductRow, ReviewRow } from './api'

export interface AdminReview extends ReviewRow {
  author_name: string
  is_approved: boolean
  product: { title: string } | null
}

export interface SubscriberRow {
  id: string
  email: string
  is_active: boolean
  created_at: string
}

export async function verifyAdminMembership(userId: string): Promise<boolean> {
  const { data, error } = await requireSupabase()
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) return false
  return Boolean(data)
}

export async function adminProducts(): Promise<ProductRow[]> {
  const { data, error } = await requireSupabase()
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as ProductRow[]
}

export async function saveAdminProduct(
  product: Partial<ProductRow> &
    Pick<
      ProductRow,
      'slug' | 'title' | 'category' | 'retailer' | 'affiliate_url' | 'price_kes' | 'description'
    >,
): Promise<void> {
  const { id, discount_percent: _discount, ...values } = product
  void _discount
  const client = requireSupabase()
  const result = id
    ? await client.from('products').update(values).eq('id', id)
    : await client.from('products').insert(values)
  if (result.error) throw result.error
}

export async function deleteAdminProduct(id: string): Promise<void> {
  const { error } = await requireSupabase().from('products').delete().eq('id', id)
  if (error) throw error
}

export async function adminReviews(approved: boolean): Promise<AdminReview[]> {
  const { data, error } = await requireSupabase()
    .from('reviews')
    .select('*, product:products(title)')
    .eq('is_approved', approved)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as AdminReview[]
}

export async function setReviewApproval(id: string, isApproved: boolean): Promise<void> {
  const { error } = await requireSupabase()
    .from('reviews')
    .update({ is_approved: isApproved })
    .eq('id', id)
  if (error) throw error
}

export async function deleteAdminReview(id: string): Promise<void> {
  const { error } = await requireSupabase().from('reviews').delete().eq('id', id)
  if (error) throw error
}

export async function adminBlogs(): Promise<BlogRow[]> {
  const { data, error } = await requireSupabase()
    .from('blogs')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as BlogRow[]
}

export async function saveAdminBlog(
  blog: Partial<BlogRow> & Pick<BlogRow, 'slug' | 'title' | 'excerpt' | 'content'>,
): Promise<void> {
  const { id, ...values } = blog
  const result = id
    ? await requireSupabase().from('blogs').update(values).eq('id', id)
    : await requireSupabase().from('blogs').insert(values)
  if (result.error) throw result.error
}

export async function deleteAdminBlog(id: string): Promise<void> {
  const { error } = await requireSupabase().from('blogs').delete().eq('id', id)
  if (error) throw error
}

export async function adminSubscribers(): Promise<SubscriberRow[]> {
  const { data, error } = await requireSupabase()
    .from('subscribers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as SubscriberRow[]
}
