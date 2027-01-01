import { serviceRoot } from './environment.js'

export const previewLab =
  location.hostname === '127.0.0.1' && !!document.querySelector('meta[name="mccag-preview"]')
export async function community(action, data = {}, signal) {
  // The standalone preview never sends account or publication data to the live service.
  if (globalThis.MCCAG_OFFLINE) return globalThis.MCCAG_OFFLINE.gallery.request(action, data)
  const ctl = new AbortController()
  const cancel = () => ctl.abort()
  const timer = setTimeout(cancel, action === 'submit' ? 30000 : 18000)
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const context = {}
    if (!['send', 'reset', 'inspect', 'notices', 'randomName', 'interfaceLanguage', 'rules'].includes(action))
      window.dispatchEvent(new CustomEvent('mccag:visit', { detail: context }))
    const response = await fetch(serviceRoot + '?api=community', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      keepalive: action === 'shareClick',
      signal: ctl.signal,
      body: JSON.stringify({ ...data, action, visit: context.visit }),
    })
    // A gateway can return an empty or HTML error page. Preserve its HTTP
    // status instead of turning a rate limit into a retryable JSON parse error.
    const result = response.ok ? await response.json() : await response.json().catch(() => null)
    if (response.ok && (!result || typeof result !== 'object')) throw SyntaxError('failed')
    if (!response.ok || result?.error) {
      let reason = typeof result?.error === 'string' ? result.error : 'failed'
      if (response.status === 429 && !['quota', 'firstQuota', 'queueFull', 'registrationWait'].includes(reason))
        reason = action === 'send' && reason === 'limited' ? 'limited' : 'rate'
      const error = Error(reason)
      error.status = response.status
      if (reason === 'banned') error.details = result.details
      if (reason === 'registrationWait') error.hours = result.hours
      if (Number.isInteger(result?.limit)) {
        error.limit = result.limit
        error.retryAt = result.retryAt
      }
      throw error
    }
    return result
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}
export function reasonText(c,item) {
  return item.note || (document.documentElement.lang.startsWith('zh') && item.description) || c('reason' + item.reason) || c('reasonother')
}
export function errorText(c, e) {
  if (['quota', 'firstQuota', 'queueFull'].includes(e.message)) {
    const text = c(e.message)
    if (text === '') return ''
    if (!text || !Number.isInteger(e.limit) || e.limit < 1) return c('rate')
    const message = text.replaceAll('{limit}', e.limit)
    if (e.message === 'queueFull') return message
    const date = new Date(e.retryAt * 1000)
    if (!Number.isInteger(e.retryAt) || e.retryAt <= 0 || !Number.isFinite(date.getTime())) return c('rate')
    const lang = document.documentElement.lang
    // Some mobile browsers reject timeZoneName: 'shortOffset'.
    const time = date.toLocaleString(lang, {
      timeZone: 'Asia/Shanghai', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    return message.replaceAll('{time}', time + (lang.startsWith('zh') ? '（北京时间）' : ' (GMT+8)'))
  }
  if (e.message === 'registrationWait') {
    const text = c('registrationWait')
    if (text === '') return ''
    return text && Number.isInteger(e.hours) && e.hours > 0 ? text.replaceAll('{hours}', e.hours) : c('rate')
  }
  if (e.message === 'banned' && e.details) {
    if (!c('accountBan')) return ''
    const end = e.details.until_time
    const limit = end > 1e11 ? c('permanent') :
      c('until').replace('{date}', new Date(end * 1000).toLocaleString())
    return [c('accountBan'), limit, reasonText(c, e.details)].filter(Boolean).join(' · ')
  }
  return navigator.onLine === false
    ? c('offline')
    : (/^[a-zA-Z]{2,36}$/.test(e.message) ? c(e.message) : null) ?? c(e.status === 429 ? 'rate' : 'failed')
}
