// Firebase setup: app, App Check, and the AI Logic service.
//
// Every model call in this project goes through Firebase AI Logic (`firebase/ai`).
// Project settings come from `.env.local` (not committed); see `.env.example`.

import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAI, GoogleAIBackend } from 'firebase/ai'

const env = import.meta.env

/** True when a real Firebase project is wired in. Cloud calls need this. */
export const firebaseConfigured = Boolean(
  env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_APP_ID,
)

// Without a project the SDK still needs an app object. These placeholders let
// the on-device path run (it never touches the network); cloud calls are
// switched off in the UI until a real project is configured.
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY ?? 'not-configured',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? 'not-configured',
  appId: env.VITE_FIREBASE_APP_ID ?? 'not-configured',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
})

if (firebaseConfigured) {
  if (env.DEV) {
    // Local development uses the App Check debug provider. The token is read
    // from `.env.local` or generated and printed in the console. Never commit it.
    ;(self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
      env.VITE_APPCHECK_DEBUG_TOKEN || true
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY || 'debug-only'),
    isTokenAutoRefreshEnabled: true,
  })
}

/** Firebase AI Logic, Gemini Developer API backend, with one-time App Check tokens. */
export const ai = getAI(app, {
  backend: new GoogleAIBackend(),
  useLimitedUseAppCheckTokens: firebaseConfigured,
})
