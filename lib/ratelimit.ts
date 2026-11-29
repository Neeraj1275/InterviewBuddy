import { Ratelimit } from '@upstash/ratelimit'
import { redis } from './store'

// burst control (used in middleware for every /api call)
export const perMinute = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, '1 m'),
  prefix: 'rl:min',
})
// API-credit cap per user (chat messages + feedback generations)
export const perDay = new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(150, '1 d'),
  prefix: 'rl:day',
})
