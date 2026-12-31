import { post } from './requests.js'
import { readCode, shortToken } from './share.js'

// Main editor and community always copy the same localized steps, including old templates.
export function shareInstructions(t, code) {
  const steps = t('shareSteps')
  return steps.includes('{code}') ? steps.replace('{code}', code) : steps + '\n' + code
}

const token = /^[2-9A-HJ-NP-Z]{8}$/
// An official account may be restricted after the last use. Only other sources can skip the server.
function official(payload) {
  try { return readCode(payload).identity?.method === 'mojang' } catch { return false }
}
const issued = new Map(),
  resolved = new Map(),
  issuing = new Map(),
  resolving = new Map()
function remember(payload, code) {
  if (official(payload)) return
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
    const { codes } = await post('shorten', { codes: payloads }, { timeout: 12500 })
    if (
      Array.isArray(codes) &&
      codes.length === payloads.length &&
      codes.every((v) => typeof v === 'string' && token.test(v))
    ) {
      codes.forEach((code, i) => remember(payloads[i], code))
      return codes
    }
  } catch (e) {
    if (payloads.some(official)) throw shareFailure(e)
  }
  if (payloads.some(official)) throw Error('cmcheckFailed')
  return payloads
}
function shareFailure(e) {
  if (e.reason === 'blockedSkin' || e.status === 403) return Error('skinBlocked')
  if (e.reason === 'noProfile') return Error('lookupFailed')
  if (e.status === 429) return Error('rateError')
  if (e.status === 409) return Error('cmskinChanged')
  return Error('cmcheckFailed')
}
export async function verifyCopy(code) {
  if (globalThis.MCCAG_OFFLINE) return
  try {
    await post('resolve', { token: code, purpose: 'share' }, { keepalive:false, timeout:10000 })
  } catch (e) {
    throw shareFailure(e)
  }
}
export async function issueCodes(payloads) {
  if (globalThis.MCCAG_OFFLINE) return globalThis.MCCAG_OFFLINE.gallery?.issue(payloads) || payloads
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
  let payload = resolved.get(code), profile
  try {
    if (!payload && globalThis.MCCAG_OFFLINE) {
      const local = globalThis.MCCAG_OFFLINE.gallery
      if (!local) throw Error('resolveError')
      payload = local.resolve(code)
      if (!payload) throw Object.assign(Error('codeMissing'), { status:404 })
    }
    if (!payload) {
      if (!resolving.has(code))
        resolving.set(
          code,
          post('resolve', { token: code }, { keepalive: false, timeout: 10500 })
            .finally(() => resolving.delete(code)),
        )
      profile = await resolving.get(code)
      payload = profile.code
    }
  } catch (e) {
    if (e.reason === 'blockedSkin' || e.reason === 'noProfile' || [403, 409, 429].includes(e.status)) throw shareFailure(e)
    throw Error(e.status === 404 ? 'codeMissing' : 'resolveError')
  }
  const decoded = readCode(payload)
  if (decoded.identity?.method === 'mojang' && /^[0-9a-f]{32}$/.test(profile?.uuid))
    Object.assign(decoded.identity, { name: profile.player, uuid: profile.uuid })
  remember(payload, code)
  return { ...decoded, code }
}

// Remember only a handful of codes, never the local background image.
const customBackgrounds = new Set()
export function markBackground(code, custom) {
  if (custom) {
    if (customBackgrounds.size >= 24) customBackgrounds.delete(customBackgrounds.values().next().value)
    customBackgrounds.add(code)
  } else customBackgrounds.delete(code)
}
export const tokenWithBackground = text => customBackgrounds.has(shortToken(text) || text)
