// Anonymous usage ping: counts app opens per platform and version.
// Sends no identifiers, names, call codes or device details - see
// signaling-server/src/usage-rules.ts for exactly what the server accepts.

const USAGE_URL = 'https://entavi-signaling.avdo.workers.dev/usage'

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
