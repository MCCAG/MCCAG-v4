// Bound both connection time and JSON decoding on slow or interrupted connections.
export async function readJSON(url, options = {}, timeout = 9000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    if (!response.ok) {
      const error = Error('HTTP ' + response.status)
      error.status = response.status
      throw error
    }
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

export const retryable = (error) => !error.status || error.status === 408 || error.status >= 500
