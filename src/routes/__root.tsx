import {
  HeadContent,
  Link,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { PostHogAnalytics } from '#/integrations/analytics/posthog'
import {
  GoogleTagManagerNoScript,
  GoogleTagManagerPageView,
  GoogleTagManagerScript,
} from '#/integrations/analytics/google-tag-manager'
import TanStackQueryDevtools from '#/integrations/tanstack-query/devtools'
import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      { name: 'theme-color', content: '#f5f1e8' },
      {
        name: 'description',
        content:
          'Accel Sphere creates personalized, adaptive learning paths built around your goals.',
      },
      { title: 'Accel Sphere' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
  notFoundComponent: RootNotFound,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <GoogleTagManagerScript />
      </head>
      <body>
        <GoogleTagManagerNoScript />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <header className="site-header">
          <Link to="/" className="brand" translate="no">
            <span className="brand-mark" aria-hidden="true">
              A
            </span>
            Accel Sphere
          </Link>
          <nav className="site-nav" aria-label="Account">
            <Link to="/signin" activeProps={{ 'aria-current': 'page' }}>
              Sign in
            </Link>
            <Link
              to="/signup"
              className="nav-signup"
              activeProps={{ 'aria-current': 'page' }}
            >
              Get started
            </Link>
          </nav>
        </header>
        <main id="main-content">{children}</main>
        <GoogleTagManagerPageView />
        <PostHogAnalytics />
        <TanStackDevtools
          config={{ position: 'bottom-right' }}
          plugins={[
            {
              name: 'TanStack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

function RootNotFound() {
  return (
    <section className="page-shell empty-state">
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p>The page may have moved, or the URL may be incorrect.</p>
      <Link to="/" className="button-link">
        Return home
      </Link>
    </section>
  )
}
