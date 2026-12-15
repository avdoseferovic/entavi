// Anonymous usage ping: counts app opens per platform and version.
// Sends no identifiers, names, call codes or device details - see
// validateUsagePing in the entavi-backend repo (src/launch.ts) for exactly what the server accepts.

const USAGE_URL = 'https://entavi-backend.avdo.workers.dev/api/usage'

type UsagePlatform = 'web' | 'macos' | 'windows' | 'linux'

function detectPlatform(): UsagePlatform {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return 'web'
  const ua = navigator.userAgent
  if (/Mac/i.test(ua)) return 'macos'
  if (/Windows/i.test(ua)) return 'windows'
  return 'linux'
}

export function trackAppOpen(): void {
  if (import.meta.env.DEV) return
  const body = JSON.stringify({
    event: 'app.open',
    platform: detectPlatform(),
    version: __APP_VERSION__,
  })
  // A plain string body is sent as text/plain, so no CORS preflight is needed.
  fetch(USAGE_URL, { method: 'POST', body, keepalive: true }).catch(() => {})
}
