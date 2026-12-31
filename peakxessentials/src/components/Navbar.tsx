import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import type { Currency } from '../types/product'
import { categories, products } from '../data/products'

interface NavbarProps {
  currency: Currency
  onCurrencyChange: (currency: Currency) => void
}
export function Navbar({ currency, onCurrencyChange }: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const results = query.trim()
    ? products
        .filter((p) =>
          `${p.title} ${p.category} ${p.tags.join(' ')}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .slice(0, 4)
    : []
  useEffect(() => {
    if (searchOpen) inputRef.current?.focus()
  }, [searchOpen])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSearchOpen(false)
    if (results[0]) navigate(`/product/${results[0].slug}`)
  }
  return (
    <>
      <div className="announcement">
        <span>Thoughtful finds. Better everyday.</span>
        <span className="announcement-right">
          A little something for your everyday <span>↗</span>
        </span>
      </div>
      <header className="site-header">
        <div className="nav-inner">
          <button
            type="button"
            className="icon-button search-trigger"
            aria-label="Open product search"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={19} />
          </button>
          <Link to="/" className="brand" aria-label="Peak & Essentials home">
            <span className="brand-mark">
              p<span>.</span>
            </span>
            <span className="brand-name">
              peak<span>&</span>essentials
            </span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            <NavLink to="/">Discover</NavLink>
            {categories.map((category) => (
              <NavLink key={category} to={`/category/${category.toLowerCase()}`}>
                {category}
              </NavLink>
            ))}
          </nav>
          <div className="nav-tools">
            <button
              type="button"
              className="icon-button desktop-search"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={18} />
              <span>Search</span>
            </button>
            <label className="currency-select">
              <span className="sr-only">Currency</span>
              <select
                value={currency}
                onChange={(event) => onCurrencyChange(event.target.value as Currency)}
              >
                <option value="KES">KES</option>
                <option value="USD">USD</option>
              </select>
            </label>
          </div>
        </div>
      </header>
      {searchOpen && (
        <div
          className="search-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false)
          }}
        >
          <section
            className="search-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
          >
            <div className="search-heading">
              <span className="eyebrow">Find your next favourite</span>
              <button
                className="icon-button"
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
              >
                <X size={19} />
              </button>
            </div>
            <form className="search-form" onSubmit={submit}>
              <Search size={21} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the good stuff..."
                aria-label="Search products"
              />
              <button type="submit" aria-label="Submit search">
                <ArrowRight size={19} />
              </button>
            </form>
            <div className="search-results">
              {query.trim() ? (
                results.length ? (
                  results.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                    >
                      <img src={item.images[0]} alt="" />
                      <span>
                        {item.title}
                        <small>{item.category}</small>
                      </span>
                      <ArrowRight size={16} />
                    </Link>
                  ))
                ) : (
                  <p className="empty-search">No finds yet. Try “home” or “audio”.</p>
                )
              ) : (
                <p className="search-hint">Try “headphones”, “fashion”, or “home”.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
