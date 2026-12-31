import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories } from '../data/products'
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner container">
        <div className="footer-top">
          <div className="footer-brand-block">
            <Link to="/" className="brand footer-brand">
              <span className="brand-mark">
                p<span>.</span>
              </span>
              <span className="brand-name">
                peak<span>&</span>essentials
              </span>
            </Link>
            <p>
              Good things, well found.
              <br />
              The everyday, a little more considered.
            </p>
            <a
              href="https://instagram.com"
              className="social-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Find us on Instagram <ArrowUpRight size={13} />
            </a>
          </div>
          <div className="footer-links">
            <div>
              <span className="footer-label">EXPLORE</span>
              <Link to="/journal">Journal</Link>
              {categories.map((category) => (
                <Link key={category} to={`/category/${category.toLowerCase()}`}>
                  {category}
                </Link>
              ))}
            </div>
            <div>
              <span className="footer-label">THE DETAILS</span>
              <Link to="/">About us</Link>
              <Link to="/disclosure">Disclosure policy</Link>
              <a href="mailto:hello@peakandessentials.com">Contact</a>
            </div>
          </div>
          <div className="footer-note">
            <span className="eyebrow">A SMALL REMINDER</span>
            <p>The best things are the ones you use every day.</p>
            <span className="footer-scribble">Find your everyday ✳</span>
          </div>
        </div>
        <div className="affiliate-notice">
          <span className="notice-star">✳</span>
          <p>
            <strong>A quick note on links.</strong> Some links are affiliate links. If you shop
            through them, we may earn a commission at no extra cost to you.{' '}
            <Link to="/disclosure">
              Here’s our full disclosure <ArrowUpRight size={12} />
            </Link>
          </p>
        </div>
        <div className="footer-bottom">
          <span>© 2026 PEAK &amp; ESSENTIALS. MADE FOR THE EVERYDAY.</span>
          <span>INDEPENDENTLY CURATED · EST. 2026</span>
          <a href="#top">BACK TO TOP ↑</a>
        </div>
      </div>
    </footer>
  )
}
