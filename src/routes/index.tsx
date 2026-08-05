import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Home | App Starter' }] }),
  component: HomePage,
})

function HomePage() {
  return (
    <section className="page-shell hero">
      <p className="eyebrow">Ready for your next project</p>
      <h1>A clean, typed full-stack foundation.</h1>
      <p className="lede">
        TanStack Start, Supabase Auth, Prisma, PostgreSQL, and production-minded
        validation, security, observability, and testing patterns are ready to
        extend.
      </p>
      <div className="status-grid" aria-label="Starter capabilities">
        {[
          ['Routing', 'TanStack Router'],
          ['Data', 'TanStack Query'],
          ['Auth', 'Supabase'],
          ['Database', 'Prisma + PostgreSQL'],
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
