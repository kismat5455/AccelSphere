import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Personalized Learning | Accel Sphere' }] }),
  component: HomePage,
})

function HomePage() {
  return (
    <section className="page-shell hero">
      <p className="eyebrow">Your AI learning navigator</p>
      <h1>The most direct path from where you are to where you want to be.</h1>
      <p className="lede">
        Accel Sphere understands your goals, identifies the gaps holding you
        back, and builds a personalized learning path that adapts as you grow.
      </p>
      <div className="hero-actions">
        <Link className="button-link" to="/signup">
          Build your learning path
        </Link>
        <Link className="text-link" to="/signin">
          Sign in
        </Link>
      </div>
      <div className="status-grid" aria-label="How Accel Sphere helps">
        {[
          ['Goal first', 'Begin with what you want to achieve'],
          ['Deeply personal', 'Build on what you already know'],
          ['Focused', 'Learn only what moves you forward'],
          ['Adaptive', 'Reroute as your understanding grows'],
        ].map(([label, value]) => (
          <article className="status-card" key={label}>
            <p>{label}</p>
            <h2>{value}</h2>
          </article>
        ))}
      </div>
    </section>
  )
}
