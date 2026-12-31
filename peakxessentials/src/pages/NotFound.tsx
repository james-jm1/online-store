import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <main className="not-found container">
      <span className="eyebrow">A LITTLE DETOUR</span>
      <h1>
        That page is
        <br />
        <em>hard to find.</em>
      </h1>
      <p>This page may have moved along. Take a look at the rest of the edit.</p>
      <Link to="/" className="button-dark">
        Back to the edit <ArrowRight size={16} />
      </Link>
    </main>
  )
}
