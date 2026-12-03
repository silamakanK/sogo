/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  /** OAuth client id from Google Cloud: shows "Continuer avec Google" when set. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
  /** Sentry project key for the front: reports crashes when set. */
  readonly VITE_SENTRY_DSN?: string
}
