import { serviceRoot } from './environment.js'

export const previewLab =
  location.hostname === '127.0.0.1' && !!document.querySelector('meta[name="mccag-preview"]')
export async function community(action, data = {}, signal) {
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
    const result = await response.json()
    if (!response.ok || result.error) {
      const error = Error(result.error || 'failed')
      error.status = response.status
      if (result.error === 'banned') error.details = result.details
      if (result.error === 'registrationWait') error.hours = result.hours
      if (Number.isInteger(result.limit)) {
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
  if (['quota', 'firstQuota', 'queueFull'].includes(e.message) && e.limit) {
    const time = e.retryAt ? new Date(e.retryAt * 1000).toLocaleString(document.documentElement.lang) : ''
    return c(e.message).replace('{limit}', e.limit).replace('{time}', time)
  }
  if (e.message === 'registrationWait') return c('registrationWait').replace('{hours}', e.hours || 24)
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
