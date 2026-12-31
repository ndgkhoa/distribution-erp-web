import { http, HttpResponse } from 'msw/http'

export const healthHandlers = [http.get('/v1/health', () => HttpResponse.json({ status: 'ok' }))]
