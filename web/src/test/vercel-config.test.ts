import { pathToRegexp } from 'path-to-regexp'
import { describe, expect, it } from 'vitest'
import config from '../../vercel.json'

// Vercel rejects the whole deployment when a route source is not valid
// path-to-regexp (e.g. a capturing group inside a group): catch it in CI.
describe('vercel.json', () => {
  const sources = [...config.rewrites, ...config.headers].map((rule) => rule.source)

  it.each(sources)('route source %s is valid for Vercel', (source) => {
    expect(() => pathToRegexp(source)).not.toThrow()
  })

  it('serves the app shell for client-side routes and never caches the service worker', () => {
    expect(pathToRegexp(config.rewrites[0].source).test('/boucher/argent/stats')).toBe(true)
    const noCache = config.headers.filter((rule) => rule.headers.some((h) => h.value.includes('max-age=0')))
    expect(noCache.some((rule) => pathToRegexp(rule.source).test('/sw.js'))).toBe(true)
  })
})
