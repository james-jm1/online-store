import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function Disclosure() {
  return (
    <main className="disclosure-page container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Affiliate disclosure</span>
      </div>
      <Link to="/" className="back-link">
        <ArrowLeft size={15} /> Back to the edit
      </Link>
      <span className="eyebrow">
        <i className="tiny-line" /> THE IMPORTANT DETAILS
      </span>
      <h1>
        A note on
        <br />
        <em>how we shop.</em>
      </h1>
      <div className="disclosure-body">
        <p className="disclosure-lede">
          A little transparency goes a long way. Here’s how our recommendations work.
        </p>
        <h2>Affiliate disclosure</h2>
        <p>
          Peak &amp; Essentials participates in affiliate marketing programmes. Some links on this
          site are affiliate links, which means we may earn a commission if you click a link and
          make a qualifying purchase from a retailer. This comes at no additional cost to you.
        </p>
        <p>
          When you choose to shop through one of these links, you’ll complete your purchase directly
          with the retailer. The retailer handles pricing, payment, fulfilment, returns, and
          customer service. Product availability and prices may change on the retailer’s site.
        </p>
        <h2>Our recommendations</h2>
        <p>
          We select products based on their usefulness, design, and fit with the collections we
          curate. A commission may help support our work, but it doesn’t change the price you pay.
          We aim to describe products accurately and encourage you to review the retailer’s product
          details before purchasing.
        </p>
        <h2>Amazon Associates</h2>
        <p>
          As an Amazon Associate, Peak &amp; Essentials earns from qualifying purchases. We may also
          participate in affiliate programmes with other retailers such as Jumia and AliExpress.
          Links to participating merchants are labelled on product cards and detail pages.
        </p>
        <p className="disclosure-updated">Last updated: December 31, 2026</p>
      </div>
    </main>
  )
}
