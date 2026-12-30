import { loadArt } from './media.js'
import { serviceRoot } from './environment.js'
import { safeLink } from './content.js'
const byId = (id) => document.getElementById(id)
export function activeAd(config, now) {
  let active = config.default,
    next = Infinity
  for (const slot of config.schedule || []) {
    if (slot.start > now) next = Math.min(next, slot.start)
    if (slot.end > now) next = Math.min(next, slot.end)
    if (slot.start <= now && now < slot.end) active = slot
  }
  return { active, next }
}
export function adDisplay(offline) {
  const ad = byId('sponsor'),
    donate = byId('donate'),
    foot = document.querySelector('.footer-link[i18n="donate"]')
  if (offline && !offline.ads) {
    ad.hidden = true
    return () => {}
  }
  const big = ad.querySelector('source'),
    small = ad.querySelector('img'),
    sidebar = window.matchMedia(big.media)
  const fallback = {
    big: offline?.ads?.big || serviceRoot + 'Ads/Big.jpg',
    small: offline?.ads?.small || serviceRoot + 'Ads/Small.jpg',
    link: ad.href,
    donate: donate.href,
  }
  let clockOffset = 0,
    config,
    timer
  function imageUrl(file) {
    if (
      !file ||
      typeof file.name !== 'string' ||
      !/^([a-zA-Z0-9 _.-]|[^\x00-\x7F])+\.(png|jpe?g|webp|gif|avif)$/i.test(file.name)
    )
      return null
    return serviceRoot + '?api=art&file=' + encodeURIComponent(file.name) + '&v=' + encodeURIComponent(file.version)
  }
  // Cache just the artwork actually displayed. Cache Storage is optional on locked-down browsers.
  const db = 'mccag:ads:v1'
  let serial = 0,
    last = '',
    blob
  async function artwork(file, direct) {
    if (!direct) return direct
    let timeout
    const url =
      serviceRoot +
      '?api=art&file=' +
      encodeURIComponent(file.name) +
      '&v=' +
      encodeURIComponent(file.version)
    try {
      if (!window.caches) return direct
      const store = await caches.open(db)
      let response = await store.match(url)
      if (!response) {
        const controller = new AbortController()
        timeout = setTimeout(() => controller.abort(), 8000)
        response = await fetch(url, { credentials: 'omit', cache: 'force-cache', signal: controller.signal })
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) return direct
        const copy = response.clone()
        store
          .put(url, copy)
          .then(async () => {
            const keys = await store.keys()
            for (const old of keys.slice(0, -6)) await store.delete(old)
          })
          .catch(() => {})
      }
      return URL.createObjectURL(await response.blob())
    } catch {
      return direct
    } finally {
      clearTimeout(timeout)
    }
  }
  function display() {
    clearTimeout(timer)
    const now = Date.now() + clockOffset
    const { active, next } = config?.default ? activeAd(config, now) : { active: fallback }
    async function apply(item) {
      const wide = sidebar.matches
      const file = wide ? item.big : item.small
      const direct = imageUrl(file)
      if (!direct && item !== fallback && item !== config.default) return apply(config.default)
      const link = wide ? item.bigLink : item.smallLink
      const src = direct || (wide ? fallback.big : fallback.small)
      const href = (direct && safeLink(link || item.link)) || fallback.link
      foot.href = donate.href = safeLink(config?.default?.donate) || fallback.donate
      ad.dataset.campaign = item.key && file?.version ? item.key + '_' + file.version : ''
      ad.href = href
      if (last === src) return
      last = src
      const id = ++serial
      const url = direct ? await artwork(file, direct) : src
      if (id !== serial) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url)
        return
      }
      if (blob) URL.revokeObjectURL(blob)
      blob = url.startsWith('blob:') ? url : null
      loadArt(
        small,
        url,
        direct
          ? () => {
              window.dispatchEvent(new Event('mccag:adError'))
              if (id !== serial) return
              last = ''
              apply(item === config.default ? fallback : config.default)
            }
          : null,
      )
    }
    apply(active)
    if (Number.isFinite(next)) timer = setTimeout(display, Math.min(2147483000, Math.max(25, next - now + 5)))
  }
  // The <picture> breakpoint controls both the chosen image and its destination.
  sidebar.addEventListener('change', display)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) display()
  })
  return (ads, serverTime) => {
    const was = config
    const previousOffset = clockOffset
    config = offline ? null : ads
    if (serverTime) clockOffset = serverTime - Date.now()
    if (!last || was !== ads || Math.abs(previousOffset - clockOffset) > 1000) display()
  }
}
