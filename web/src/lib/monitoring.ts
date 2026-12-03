// Error reporting to Sentry, only when VITE_SENTRY_DSN is set (Vercel → Environment Variables).
// The SDK is loaded on demand, so the app stays as light as before when it is off.
type SentryModule = typeof import('@sentry/react')

let sentry: Promise<SentryModule> | null = null

export function startMonitoring() {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (!dsn || sentry) return
  sentry = import('@sentry/react').then((Sentry) => {
    // No IPs, cookies or form contents: clients' phones and addresses stay out of Sentry.
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      dataCollection: { userInfo: false, cookies: false, httpBodies: [], urlQueryParams: false, stackFrameVariables: false },
    })
    return Sentry
  })
}

export function reportError(error: unknown) {
  void sentry?.then((Sentry) => Sentry.captureException(error))
}

/** Tags errors with who hit them (id and role only). */
export function identifyUser(user: { id: number; role: string } | null) {
  void sentry?.then((Sentry) => Sentry.setUser(user ? { id: String(user.id), role: user.role } : null))
}
