import { serviceRoot } from './environment.js'

// Bound both connection time and JSON decoding on slow or interrupted connections.
export async function readJSON(url, options = {}, timeout = 9000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    if (!response.ok) {
      const error = Error('HTTP ' + response.status)
      error.status = response.status
      if (response.headers.get('content-type')?.includes('application/json')) {
        const body = await response.json().catch(() => null)
        if (typeof body?.error === 'string') error.reason = body.error
      }
      throw error
    }
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

export const retryable = (error) => !error.status || error.status === 408 || error.status >= 500

// A simple text/plain POST works with both fetch and sendBeacon without a CORS preflight.
export function post(action, payload, { keepalive = true, timeout } = {}) {
  return readJSON(serviceRoot + '?api=' + action, {
    method: 'POST',
    credentials: action === 'open' && location.origin !== 'null' ? 'include' : 'omit',
    body: JSON.stringify(payload),
    cache: 'no-store',
    keepalive,
  }, timeout)
}
