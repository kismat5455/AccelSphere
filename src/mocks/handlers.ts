import { http, HttpResponse } from 'msw'

export const handlers = [
  http.get('/api/health', () => {
    return HttpResponse.json({
      ok: true,
      service: 'app-starter',
      timestamp: new Date().toISOString(),
    })
  }),
]
