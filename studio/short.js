import { serviceRoot } from './environment.js'
import { readCode, shortToken } from './share.js'

const token = /^[2-9A-HJ-NP-Z]{8}$/
async function request(action, data) {
  if (globalThis.MCCAG_OFFLINE) throw Error('offline')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4500)
  try {
    const response = await fetch(serviceRoot + '?api=' + action, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      keepalive: action === 'shorten',
      body: JSON.stringify(data),
      signal: controller.signal,
    })
    if (!response.ok) throw Error(response.status === 404 ? 'missing' : 'service')
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}
// A short token is immutable. Keep only a small tab-local cache, never clipboard contents.
const issued = new Map(),
  resolved = new Map(),
  issuing = new Map(),
  resolving = new Map()
function remember(payload, code) {
  if (issued.size >= 48 && !issued.has(payload)) {
    const oldest = issued.keys().next().value
    resolved.delete(issued.get(oldest))
    issued.delete(oldest)
  }
  issued.set(payload, code)
  resolved.set(code, payload)
}
async function send(payloads) {
  try {
    const { codes } = await request('shorten', { codes: payloads })
    if (
      Array.isArray(codes) &&
      codes.length === payloads.length &&
      codes.every((v) => typeof v === 'string' && token.test(v))
    ) {
      codes.forEach((code, i) => remember(payloads[i], code))
      return codes
    }
  } catch {}
  return payloads
}
export async function issueCodes(payloads) {
  if (globalThis.MCCAG_OFFLINE) return payloads
  const missing = [...new Set(payloads.filter((p) => !issued.has(p) && !issuing.has(p)))]
  if (missing.length) {
    const pending = send(missing)
    missing.forEach((payload, i) =>
      issuing.set(
        payload,
        pending.then((codes) => codes[i]).finally(() => issuing.delete(payload)),
      ),
    )
  }
  return Promise.all(payloads.map((p) => issued.get(p) || issuing.get(p) || p))
}
export async function resolveShare(text) {
  const code = shortToken(text)
  if (!code) return readCode(text)
  let payload = resolved.get(code)
  try {
    if (!payload) {
      if (!resolving.has(code))
        resolving.set(
          code,
          request('resolve', { token: code }).finally(() => resolving.delete(code)),
        )
      payload = (await resolving.get(code)).code
    }
  } catch (e) {
    throw Error(e.message === 'missing' ? 'codeMissing' : 'resolveError')
  }
  const decoded = readCode(payload)
  remember(payload, code)
  return { ...decoded, code }
}
