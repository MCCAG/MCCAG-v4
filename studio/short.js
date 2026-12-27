import { serviceRoot } from './environment.js'
import { readCode } from './share.js'

const token = /^[2-9A-HJ-NP-Z]{8}$/
async function request(action, data) {
  if (globalThis.MCCAG_OFFLINE) throw Error('offline')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4500)
  try {
    const response = await fetch(serviceRoot + '?api=' + action, {
      method: 'POST', credentials: 'omit', cache: 'no-store', keepalive: action === 'shorten',
      body: JSON.stringify(data), signal: controller.signal,
    })
    if (!response.ok) throw Error(response.status === 404 ? 'missing' : 'service')
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}
export async function issueCodes(payloads) {
  try {
    const { codes } = await request('shorten', { codes: payloads })
    if (Array.isArray(codes) && codes.length === payloads.length &&
        codes.every((v) => typeof v === 'string' && token.test(v))) return codes
  } catch {}
  return payloads
}
export async function resolveShare(text) {
  const last = String(text).trim().split(/\r?\n/).pop().trim().toUpperCase().replace(/^(.{4})[- ](.{4})$/, '$1$2')
  if (!token.test(last)) return readCode(text)
  let result
  try {
    result = await request('resolve', { token: last })
  } catch (e) {
    throw Error(e.message === 'missing' ? 'codeMissing' : 'resolveError')
  }
  return { ...readCode(result.code), code: last }
}
