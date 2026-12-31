import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { BlogRow } from '../services/api'
import { getBlogBySlug, getBlogs } from '../services/api'

export function Journal() {
  const [posts, setPosts] = useState<BlogRow[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void getBlogs()
      .then((rows) => {
        if (active) setPosts(rows)
      })
      .catch((caught: unknown) => {
        if (active)
          setError(caught instanceof Error ? caught.message : 'Stories are unavailable right now.')
      })
    return () => {
      active = false
    }
  }, [])
  return (
    <main className="journal-page container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Journal</span>
      </div>
      <header className="journal-heading">
        <span className="eyebrow">
          <i className="tiny-line" /> NOTES FROM THE EDIT
        </span>
        <h1>
          A little more
          <br />
          <em>to the story.</em>
        </h1>
        <p>Thoughtful notes, small rituals, and the good things worth sharing.</p>
      </header>
      {error ? (
        <p className="admin-empty">Stories are taking a moment. Please try again soon.</p>
      ) : posts.length ? (
        <div className="journal-grid">
          {posts.map((post) => (
            <article className="journal-card" key={post.id}>
              <Link to={`/journal/${post.slug}`} className="journal-cover">
                {post.cover_image && <img src={post.cover_image} alt="" />}
                <span>
                  <ArrowUpRight size={17} />
                </span>
              </Link>
              <span className="eyebrow">
                {post.author} ·{' '}
                {post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}
              </span>
              <h2>
                <Link to={`/journal/${post.slug}`}>{post.title}</Link>
              </h2>
              <p>{post.excerpt}</p>
              <Link className="text-link" to={`/journal/${post.slug}`}>
                Read the story <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="journal-empty">A few good stories are on their way.</p>
      )}
    </main>
  )
}

export function JournalArticle() {
  const { slug = '' } = useParams()
  const [post, setPost] = useState<BlogRow | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    void getBlogBySlug(slug)
      .then((row) => {
        if (active) {
          setPost(row)
          setLoaded(true)
        }
      })
      .catch(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [slug])
  if (!loaded)
    return (
      <main className="journal-page container">
        <p className="journal-empty">Loading story…</p>
      </main>
    )
  if (!post)
    return (
      <main className="journal-page container">
        <Link className="back-link" to="/journal">
          <ArrowLeft size={15} /> Back to the journal
        </Link>
        <p className="journal-empty">This story could not be found.</p>
      </main>
    )
  return (
    <main className="journal-article container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/journal">Journal</Link>
        <span>/</span>
        <span>{post.title}</span>
      </div>
      <Link className="back-link" to="/journal">
        <ArrowLeft size={15} /> Back to the journal
      </Link>
      {post.cover_image && <img className="journal-hero-image" src={post.cover_image} alt="" />}
      <article>
        <span className="eyebrow">
          {post.author} ·{' '}
          {post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}
        </span>
        <h1>{post.title}</h1>
        <p className="journal-excerpt">{post.excerpt}</p>
        <div className="journal-markdown">{post.content}</div>
      </article>
    </main>
  )
}
