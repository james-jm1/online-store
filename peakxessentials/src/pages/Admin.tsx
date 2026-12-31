import { useEffect, useState, type FormEvent } from 'react'
import { Check, Download, LogOut, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import { requireSupabase, supabase } from '../lib/supabase'
import { uploadMediaImage } from '../lib/storage'
import { NotFound } from './NotFound'
import type { BlogRow, ProductRow } from '../services/api'
import {
  adminBlogs,
  adminProducts,
  adminReviews,
  adminSubscribers,
  deleteAdminBlog,
  deleteAdminProduct,
  deleteAdminReview,
  saveAdminBlog,
  saveAdminProduct,
  setReviewApproval,
  verifyAdminMembership,
  type AdminReview,
  type SubscriberRow,
} from '../services/admin'

type AccessState = 'checking' | 'signed-out' | 'admin' | 'not-admin'
type Tab = 'products' | 'reviews' | 'blogs' | 'subscribers'
const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'products', label: 'Products' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'blogs', label: 'Blogs' },
  { id: 'subscribers', label: 'Subscribers' },
]
const emptyProduct = (): ProductDraft => ({
  slug: '',
  title: '',
  subtitle: '',
  category: 'Home',
  retailer: 'Jumia',
  affiliate_url: '',
  price_kes: '',
  original_price_kes: '',
  price_usd: '',
  rating: '0',
  review_count: '0',
  description: '',
  tags: '',
  image_urls: [],
  is_featured: false,
  last_price_checked_at: '',
})
interface ProductDraft {
  slug: string
  title: string
  subtitle: string
  category: string
  retailer: string
  affiliate_url: string
  price_kes: string
  original_price_kes: string
  price_usd: string
  rating: string
  review_count: string
  description: string
  tags: string
  image_urls: string[]
  is_featured: boolean
  last_price_checked_at: string
  id?: string
}
interface BlogDraft {
  slug: string
  title: string
  excerpt: string
  content: string
  cover_image: string
  author: string
  is_published: boolean
  id?: string
}
const emptyBlog = (): BlogDraft => ({
  slug: '',
  title: '',
  excerpt: '',
  content: '',
  cover_image: '',
  author: 'Peak & Essentials',
  is_published: false,
})

function useAdminAccess() {
  const [state, setState] = useState<AccessState>(supabase ? 'checking' : 'not-admin')
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    if (!supabase) return
    let active = true
    const check = async (current: User | null) => {
      if (!active) return
      setUser(current)
      if (!current) {
        setState('signed-out')
        return
      }
      setState((await verifyAdminMembership(current.id)) ? 'admin' : 'not-admin')
    }
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          if (active) setState('signed-out')
          return
        }
        return check(data.session?.user ?? null)
      })
      .catch(() => {
        if (active) setState('signed-out')
      })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => void check(session?.user ?? null), 0)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])
  return { state, user }
}

export function Admin() {
  const { state, user } = useAdminAccess()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState<Tab>('products')
  const [refreshKey, setRefreshKey] = useState(0)
  const [signingIn, setSigningIn] = useState(false)
  useEffect(() => {
    const original = document.title
    const robots = document.querySelector('meta[name="robots"]') ?? document.createElement('meta')
    robots.setAttribute('name', 'robots')
    robots.setAttribute('content', 'noindex, nofollow, noarchive')
    document.head.append(robots)
    document.title = 'Sign in'
    return () => {
      document.title = original
      robots.remove()
    }
  }, [])
  if (state === 'not-admin') return <NotFound />
  if (state === 'checking')
    return (
      <main className="admin-gate">
        <span className="admin-spinner" aria-label="Loading" />
      </main>
    )
  if (state === 'signed-out')
    return (
      <main className="admin-gate">
        <form
          className="admin-login"
          onSubmit={async (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            setSigningIn(true)
            setAuthError('')
            try {
              const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
              if (error) setAuthError('Sign in failed. Check your credentials.')
            } catch {
              setAuthError('Sign in failed. Check your credentials.')
            } finally {
              setSigningIn(false)
            }
          }}
        >
          <label>
            Email
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {authError && <p role="alert">{authError}</p>}
          <button disabled={signingIn}>{signingIn ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </main>
    )
  return (
    <AdminWorkspace
      userEmail={user?.email ?? ''}
      tab={tab}
      setTab={setTab}
      refreshKey={refreshKey}
      refresh={() => setRefreshKey((value) => value + 1)}
    />
  )
}

function AdminWorkspace({
  userEmail,
  tab,
  setTab,
  refreshKey,
  refresh,
}: {
  userEmail: string
  tab: Tab
  setTab: (tab: Tab) => void
  refreshKey: number
  refresh: () => void
}) {
  const signOut = async () => {
    await requireSupabase().auth.signOut()
    window.location.assign('/')
  }
  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <span className="admin-overline">PRIVATE WORKSPACE</span>
          <h1>Store studio</h1>
        </div>
        <div className="admin-header-actions">
          <span>{userEmail}</span>
          <button type="button" onClick={() => void signOut()}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>
      <nav className="admin-tabs" aria-label="Store management">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <section className="admin-content">
        {tab === 'products' && <ProductsPanel key={`products-${refreshKey}`} refresh={refresh} />}
        {tab === 'reviews' && <ReviewsPanel key={`reviews-${refreshKey}`} refresh={refresh} />}
        {tab === 'blogs' && <BlogsPanel key={`blogs-${refreshKey}`} refresh={refresh} />}
        {tab === 'subscribers' && <SubscribersPanel key={`subs-${refreshKey}`} />}
      </section>
    </main>
  )
}

function PanelMessage({ error, children }: { error: string; children?: string }) {
  return (
    <>
      {error && (
        <p className="admin-message error" role="alert">
          {error}
        </p>
      )}
      {children && <p className="admin-message">{children}</p>}
    </>
  )
}

function ProductsPanel({ refresh }: { refresh: () => void }) {
  const [rows, setRows] = useState<ProductRow[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [draft, setDraft] = useState<ProductDraft | null>(null)
  const load = async () => {
    setBusy(true)
    try {
      setRows(await adminProducts())
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load products.')
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void adminProducts()
      .then((items) => {
        setRows(items)
        setError('')
      })
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : 'Could not load products.'),
      )
      .finally(() => setBusy(false))
  }, [])
  const edit = (row?: ProductRow) =>
    setDraft(
      row
        ? {
            id: row.id,
            slug: row.slug,
            title: row.title,
            subtitle: row.subtitle ?? '',
            category: row.category,
            retailer: row.retailer,
            affiliate_url: row.affiliate_url,
            price_kes: String(row.price_kes),
            original_price_kes:
              row.original_price_kes === null ? '' : String(row.original_price_kes),
            price_usd: row.price_usd === null ? '' : String(row.price_usd),
            rating: String(row.rating),
            review_count: String(row.review_count),
            description: row.description,
            tags: row.tags.join(', '),
            image_urls: row.image_urls,
            is_featured: row.is_featured,
            last_price_checked_at: row.last_price_checked_at?.slice(0, 16) ?? '',
          }
        : emptyProduct(),
    )
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft) return
    try {
      await saveAdminProduct({
        ...(draft.id ? { id: draft.id } : {}),
        slug: draft.slug.trim(),
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim() || null,
        category: draft.category.trim(),
        retailer: draft.retailer.trim(),
        affiliate_url: draft.affiliate_url.trim(),
        price_kes: Number(draft.price_kes),
        original_price_kes: draft.original_price_kes ? Number(draft.original_price_kes) : null,
        price_usd: draft.price_usd ? Number(draft.price_usd) : null,
        rating: Number(draft.rating),
        review_count: Number(draft.review_count),
        description: draft.description.trim(),
        tags: draft.tags
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        image_urls: draft.image_urls,
        is_featured: draft.is_featured,
        last_price_checked_at: draft.last_price_checked_at
          ? new Date(draft.last_price_checked_at).toISOString()
          : null,
      })
      setDraft(null)
      refresh()
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save product.')
    }
  }
  const remove = async (row: ProductRow) => {
    if (!window.confirm(`Delete “${row.title}”?`)) return
    try {
      await deleteAdminProduct(row.id)
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete product.')
    }
  }
  return (
    <>
      <div className="admin-section-heading">
        <div>
          <span className="admin-overline">YOUR CATALOG</span>
          <h2>
            Products <small>{rows.length}</small>
          </h2>
        </div>
        <button className="admin-primary" type="button" onClick={() => edit()}>
          <Plus size={16} /> Add product
        </button>
      </div>
      <PanelMessage error={error} />
      {busy ? (
        <p className="admin-empty">Loading products…</p>
      ) : rows.length === 0 ? (
        <p className="admin-empty">No products yet. Add the first product to your catalog.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Retailer</th>
                <th>Price</th>
                <th>Deal</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="admin-product-cell">
                      {row.image_urls[0] ? (
                        <img src={row.image_urls[0]} alt="" />
                      ) : (
                        <span className="admin-image-placeholder" />
                      )}
                      <span>
                        {row.title}
                        <small>/{row.slug}</small>
                      </span>
                    </div>
                  </td>
                  <td>{row.category}</td>
                  <td>{row.retailer}</td>
                  <td>
                    KES {Number(row.price_kes).toLocaleString()}
                    <small>
                      {row.price_usd === null ? 'USD —' : `USD ${Number(row.price_usd).toFixed(2)}`}
                    </small>
                  </td>
                  <td>{row.discount_percent}%</td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        aria-label={`Edit ${row.title}`}
                        onClick={() => edit(row)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${row.title}`}
                        onClick={() => void remove(row)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {draft && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDraft(null)
          }}
        >
          <form className="admin-modal" onSubmit={(event) => void submit(event)}>
            <div className="admin-modal-heading">
              <div>
                <span className="admin-overline">CATALOG</span>
                <h2>{draft.id ? 'Edit product' : 'Add product'}</h2>
              </div>
              <button type="button" aria-label="Close editor" onClick={() => setDraft(null)}>
                <X />
              </button>
            </div>
            <div className="admin-form-grid">
              <label>
                Title
                <input
                  required
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title: e.target.value,
                      slug: draft.id
                        ? draft.slug
                        : e.target.value
                            .toLowerCase()
                            .trim()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-|-$/g, ''),
                    })
                  }
                />
              </label>
              <label>
                Slug
                <input
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                />
              </label>
              <label>
                Category
                <input
                  required
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                />
              </label>
              <label>
                Retailer
                <input
                  required
                  value={draft.retailer}
                  onChange={(e) => setDraft({ ...draft, retailer: e.target.value })}
                />
              </label>
              <label>
                Affiliate URL
                <input
                  required
                  type="url"
                  value={draft.affiliate_url}
                  onChange={(e) => setDraft({ ...draft, affiliate_url: e.target.value })}
                />
              </label>
              <label>
                Subtitle
                <input
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                />
              </label>
              <label>
                Price (KES)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price_kes}
                  onChange={(e) => setDraft({ ...draft, price_kes: e.target.value })}
                />
              </label>
              <label>
                Original price (KES)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.original_price_kes}
                  onChange={(e) => setDraft({ ...draft, original_price_kes: e.target.value })}
                />
              </label>
              <label>
                Price (USD)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price_usd}
                  onChange={(e) => setDraft({ ...draft, price_usd: e.target.value })}
                />
              </label>
              <label>
                Last price check
                <input
                  type="datetime-local"
                  value={draft.last_price_checked_at}
                  onChange={(e) => setDraft({ ...draft, last_price_checked_at: e.target.value })}
                />
              </label>
              <label>
                Tags, comma separated
                <input
                  value={draft.tags}
                  onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                />
              </label>
              <label className="admin-full">
                Description
                <textarea
                  required
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>
              <label className="admin-full">
                Product images
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    try {
                      const url = await uploadMediaImage(file, 'products')
                      setDraft({ ...draft, image_urls: [...draft.image_urls, url] })
                    } catch (caught) {
                      setError(caught instanceof Error ? caught.message : 'Image upload failed.')
                    }
                  }}
                />
              </label>
              <div className="admin-image-list admin-full">
                {draft.image_urls.map((url) => (
                  <img key={url} src={url} alt="Selected product" />
                ))}
              </div>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={draft.is_featured}
                  onChange={(e) => setDraft({ ...draft, is_featured: e.target.checked })}
                />{' '}
                Featured product
              </label>
            </div>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button className="admin-primary" type="submit">
                Save product
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}

function ReviewsPanel({ refresh }: { refresh: () => void }) {
  const [approved, setApproved] = useState(false)
  const [rows, setRows] = useState<AdminReview[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void adminReviews(approved)
      .then((items) => {
        if (active) {
          setRows(items)
          setError('')
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Could not load reviews.')
      })
    return () => {
      active = false
    }
  }, [approved, refresh])
  const moderate = async (review: AdminReview, approve: boolean) => {
    try {
      if (approve) await setReviewApproval(review.id, true)
      else await deleteAdminReview(review.id)
      setRows((items) => items.filter((item) => item.id !== review.id))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update review.')
    }
  }
  return (
    <>
      <div className="admin-section-heading">
        <div>
          <span className="admin-overline">COMMUNITY</span>
          <h2>
            Reviews <small>{rows.length}</small>
          </h2>
        </div>
        <label className="admin-toggle">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />{' '}
          Approved
        </label>
      </div>
      <PanelMessage error={error} />
      {!error && rows.length === 0 ? (
        <p className="admin-empty">
          {approved ? 'No approved reviews yet.' : 'Your moderation queue is clear.'}
        </p>
      ) : (
        <div className="admin-review-list">
          {rows.map((review) => (
            <article className="admin-review" key={review.id}>
              <div>
                <span className="admin-review-product">{review.product?.title ?? 'Product'}</span>
                <span className="admin-stars">
                  {'★'.repeat(review.rating)}
                  {'☆'.repeat(5 - review.rating)}
                </span>
              </div>
              <h3>{review.author_name}</h3>
              <p>{review.comment}</p>
              <footer>
                <time>{new Date(review.created_at).toLocaleDateString()}</time>
                <div>
                  {!approved && (
                    <button
                      className="admin-approve"
                      type="button"
                      onClick={() => void moderate(review, true)}
                    >
                      <Check size={14} /> Approve
                    </button>
                  )}
                  <button
                    className="admin-delete"
                    type="button"
                    onClick={() => void moderate(review, false)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

function BlogsPanel({ refresh }: { refresh: () => void }) {
  const [rows, setRows] = useState<BlogRow[]>([])
  const [draft, setDraft] = useState<BlogDraft | null>(null)
  const [error, setError] = useState('')
  const load = async () => {
    try {
      setRows(await adminBlogs())
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load blogs.')
    }
  }
  useEffect(() => {
    void adminBlogs()
      .then((items) => {
        setRows(items)
        setError('')
      })
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : 'Could not load blogs.'),
      )
  }, [])
  const edit = (row?: BlogRow) =>
    setDraft(
      row
        ? {
            id: row.id,
            slug: row.slug,
            title: row.title,
            excerpt: row.excerpt,
            content: row.content,
            cover_image: row.cover_image ?? '',
            author: row.author,
            is_published: row.is_published,
          }
        : emptyBlog(),
    )
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft) return
    try {
      await saveAdminBlog({
        ...(draft.id ? { id: draft.id } : {}),
        slug: draft.slug.trim(),
        title: draft.title.trim(),
        excerpt: draft.excerpt.trim(),
        content: draft.content,
        cover_image: draft.cover_image || null,
        author: draft.author || 'Peak & Essentials',
        is_published: draft.is_published,
        published_at: draft.is_published ? new Date().toISOString() : null,
      })
      setDraft(null)
      refresh()
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save blog.')
    }
  }
  const remove = async (row: BlogRow) => {
    if (!window.confirm(`Delete “${row.title}”?`)) return
    try {
      await deleteAdminBlog(row.id)
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete blog.')
    }
  }
  return (
    <>
      <div className="admin-section-heading">
        <div>
          <span className="admin-overline">EDITORIAL</span>
          <h2>
            Blogs <small>{rows.length}</small>
          </h2>
        </div>
        <button className="admin-primary" type="button" onClick={() => edit()}>
          <Plus size={16} /> New post
        </button>
      </div>
      <PanelMessage error={error} />
      {rows.length === 0 ? (
        <p className="admin-empty">No posts yet. Start an editorial story.</p>
      ) : (
        <div className="admin-blog-list">
          {rows.map((row) => (
            <article key={row.id}>
              {row.cover_image ? (
                <img src={row.cover_image} alt="" />
              ) : (
                <span className="admin-image-placeholder" />
              )}
              <div>
                <span className="admin-overline">{row.is_published ? 'PUBLISHED' : 'DRAFT'}</span>
                <h3>{row.title}</h3>
                <p>{row.excerpt}</p>
              </div>
              <div className="admin-row-actions">
                <button type="button" aria-label={`Edit ${row.title}`} onClick={() => edit(row)}>
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${row.title}`}
                  onClick={() => void remove(row)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {draft && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={(event) => void submit(event)}>
            <div className="admin-modal-heading">
              <div>
                <span className="admin-overline">EDITORIAL</span>
                <h2>{draft.id ? 'Edit post' : 'New post'}</h2>
              </div>
              <button type="button" aria-label="Close editor" onClick={() => setDraft(null)}>
                <X />
              </button>
            </div>
            <div className="admin-form-grid">
              <label>
                Title
                <input
                  required
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title: e.target.value,
                      slug: draft.id
                        ? draft.slug
                        : e.target.value
                            .toLowerCase()
                            .trim()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-|-$/g, ''),
                    })
                  }
                />
              </label>
              <label>
                Slug
                <input
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                />
              </label>
              <label className="admin-full">
                Excerpt
                <input
                  required
                  value={draft.excerpt}
                  onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                />
              </label>
              <label className="admin-full">
                Markdown content
                <textarea
                  required
                  rows={9}
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                />
              </label>
              <label>
                Author
                <input
                  value={draft.author}
                  onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                />
              </label>
              <label>
                Cover image
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    try {
                      setDraft({ ...draft, cover_image: await uploadMediaImage(file, 'blogs') })
                    } catch (caught) {
                      setError(caught instanceof Error ? caught.message : 'Image upload failed.')
                    }
                  }}
                />
              </label>
              {draft.cover_image && (
                <img
                  className="admin-cover-preview admin-full"
                  src={draft.cover_image}
                  alt="Cover preview"
                />
              )}
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={draft.is_published}
                  onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })}
                />{' '}
                Published
              </label>
            </div>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button className="admin-primary" type="submit">
                Save post
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}

function SubscribersPanel() {
  const [rows, setRows] = useState<SubscriberRow[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void adminSubscribers()
      .then((items) => {
        if (active) setRows(items)
      })
      .catch((caught: unknown) => {
        if (active)
          setError(caught instanceof Error ? caught.message : 'Could not load subscribers.')
      })
    return () => {
      active = false
    }
  }, [])
  const filtered = rows.filter((row) => row.email.toLowerCase().includes(search.toLowerCase()))
  const exportCsv = () => {
    const csv = [
      'email,subscribed_at,active',
      ...filtered.map(
        (row) => `${JSON.stringify(row.email)},${JSON.stringify(row.created_at)},${row.is_active}`,
      ),
    ].join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = 'peak-essentials-subscribers.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }
  return (
    <>
      <div className="admin-section-heading">
        <div>
          <span className="admin-overline">THE OCCASIONAL GOOD THING</span>
          <h2>
            Subscribers <small>{rows.length}</small>
          </h2>
        </div>
        <button
          className="admin-secondary"
          type="button"
          onClick={exportCsv}
          disabled={!filtered.length}
        >
          <Download size={15} /> Export CSV
        </button>
      </div>
      <PanelMessage error={error} />
      {!error && rows.length === 0 ? (
        <p className="admin-empty">No subscribers yet.</p>
      ) : (
        <>
          <label className="admin-search">
            <Search size={16} />
            <input
              placeholder="Search email addresses"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Subscribed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>{row.email}</td>
                    <td>{new Date(row.created_at).toLocaleDateString()}</td>
                    <td>{row.is_active ? 'Active' : 'Unsubscribed'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="admin-empty">No matching emails.</p>}
          </div>
        </>
      )}
    </>
  )
}
