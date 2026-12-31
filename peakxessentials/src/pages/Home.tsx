import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Currency } from '../types/product'
import { categories, products as demoProducts } from '../data/products'
import { ProductCard } from '../components/ProductCard'
import { getProducts } from '../services/api'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Product } from '../types/product'
import { subscribeEmail } from '../services/api'

interface HomeProps {
  currency: Currency
}
export function Home({ currency }: HomeProps) {
  const [activeCategory, setActiveCategory] = useState('All')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterState, setNewsletterState] = useState('')
  const [newsletterBusy, setNewsletterBusy] = useState(false)
  const [products, setProducts] = useState<Product[]>(demoProducts)
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    void getProducts()
      .then((items) => {
        if (active) setProducts(items)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  const featured = products.filter((product) => product.featured).slice(0, 4)
  const visible =
    activeCategory === 'All'
      ? featured
      : featured.filter((product) => product.category === activeCategory)
  return (
    <main>
      <section className="hero container">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="kicker-dot" /> THE EVERYDAY EDIT · NO. 01
          </div>
          <h1>
            Good things,
            <br />
            <em>well found.</em>
          </h1>
          <p>
            A thoughtful collection of things that make the everyday feel a little more special.
          </p>
          <div className="hero-actions">
            <a href="#featured" className="button-dark">
              Explore the edit <ArrowUpRight size={17} />
            </a>
            <span className="hero-note">
              <Sparkles size={14} /> Curated with care
            </span>
          </div>
          <a href="#featured" className="scroll-cue">
            <ArrowDownRight size={15} /> A few good things below
          </a>
        </div>
        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=88"
            alt="A curated still life of thoughtful everyday essentials"
          />
          <div className="hero-stamp">
            <span>THE</span>
            <strong>
              good
              <br />
              edit
            </strong>
            <span>VOL. 01 · 2026</span>
          </div>
          <div className="hero-caption">
            <span>OBJECTS FOR THE EVERYDAY</span>
            <span>EST. 2026</span>
          </div>
        </div>
        <span className="hero-index">01 / 04</span>
      </section>
      <section className="ticker" aria-label="Store values">
        <div className="ticker-track">
          <span>
            GOOD THINGS, WELL FOUND <b>✳</b> THE DETAILS MATTER <b>✳</b> CURATED WITH CARE <b>✳</b>{' '}
            MADE FOR EVERYDAY <b>✳</b> GOOD THINGS, WELL FOUND <b>✳</b> THE DETAILS MATTER <b>✳</b>{' '}
            CURATED WITH CARE <b>✳</b>
          </span>
        </div>
      </section>
      <section className="featured-section container" id="featured">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              <i className="tiny-line" /> THE SHORTLIST
            </span>
            <h2>
              A few good <em>things.</em>
            </h2>
            <p>Useful, lovely, and ready for the everyday.</p>
          </div>
          <Link className="text-link" to="/category/electronics">
            Browse the edit <ArrowRight size={15} />
          </Link>
        </div>
        <div className="category-pills">
          <button
            className={`category-pill ${activeCategory === 'All' ? 'active' : ''}`}
            onClick={() => setActiveCategory('All')}
          >
            All <span>08</span>
          </button>
          {categories.map((category) => (
            <button
              key={category}
              className={`category-pill ${activeCategory === category ? 'active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category}{' '}
              <span>
                {products
                  .filter((p) => p.category === category)
                  .length.toString()
                  .padStart(2, '0')}
              </span>
            </button>
          ))}
        </div>
        <div className="product-grid">
          {visible.map((product, index) => (
            <div className={`product-grid-cell cell-${index}`} key={product.id}>
              <ProductCard product={product} currency={currency} />
            </div>
          ))}
        </div>
        <div className="mobile-browse">
          <Link to="/category/home" className="button-outline">
            Explore all finds <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <section className="editorial container">
        <div className="editorial-image">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"
            alt="A warm and considered living space"
            loading="lazy"
          />
          <span className="image-label">THE ART OF SLOW LIVING</span>
        </div>
        <div className="editorial-copy">
          <span className="eyebrow">
            <i className="tiny-line" /> A NOTE FROM US
          </span>
          <h2>
            Make room for
            <br />
            the <em>little things.</em>
          </h2>
          <p>
            We believe the things we reach for every day deserve a little thought. So we look for
            pieces that earn their place: useful, well made, and just right.
          </p>
          <Link to="/category/home" className="button-dark">
            A softer sort of home <ArrowUpRight size={17} />
          </Link>
          <span className="editorial-aside">Less, but the things you love.</span>
        </div>
      </section>
      <section className="trending-section">
        <div className="container">
          <div className="trending-heading">
            <div>
              <span className="eyebrow">
                <i className="tiny-line" /> THE PEOPLE'S PICKS
              </span>
              <h2>
                Finding their <em>way home.</em>
              </h2>
            </div>
            <span className="trending-number">LOVED LATELY · 2026</span>
          </div>
          <div className="trending-list">
            {products.slice(4, 8).map((product, i) => (
              <Link className="trending-item" to={`/product/${product.slug}`} key={product.id}>
                <span className="trending-count">0{i + 1}</span>
                <img src={product.images[0]} alt="" loading="lazy" />
                <span className="trending-name">
                  {product.title}
                  <small>
                    {product.category} · {product.merchantName}
                  </small>
                </span>
                <span className="trending-rating">★ {product.rating.toFixed(1)}</span>
                <ArrowUpRight className="trending-arrow" size={18} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="newsletter container">
        <span className="eyebrow">
          <i className="tiny-line" /> THE OCCASIONAL GOOD THING
        </span>
        <h2>
          A little inspiration,
          <br />
          <em>now and then.</em>
        </h2>
        <p>New finds, thoughtful notes, and the things worth keeping. No noise.</p>
        <form
          className="newsletter-form"
          onSubmit={async (event) => {
            event.preventDefault()
            setNewsletterBusy(true)
            setNewsletterState('')
            try {
              await subscribeEmail(newsletterEmail)
              setNewsletterState('You’re on the list. Thank you.')
              setNewsletterEmail('')
            } catch (caught) {
              setNewsletterState(
                caught instanceof Error ? caught.message : 'Could not subscribe right now.',
              )
            } finally {
              setNewsletterBusy(false)
            }
          }}
        >
          <label className="sr-only" htmlFor="newsletter-email">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            placeholder="Your email address"
            value={newsletterEmail}
            onChange={(event) => setNewsletterEmail(event.target.value)}
            required
          />
          <button type="submit" aria-label="Subscribe" disabled={newsletterBusy}>
            <ArrowRight size={18} />
          </button>
        </form>
        {newsletterState && <small role="status">{newsletterState}</small>}
        <small>By subscribing, you agree to our Privacy Policy.</small>
      </section>
    </main>
  )
}
