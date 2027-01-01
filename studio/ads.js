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
    image = ad?.querySelector('img'),
    source = ad?.querySelector('source')
  // A missing slot must not prevent the rest of the editor from starting.
  if (!image || !source) return () => {}
  if (offline && !offline.ads) {
    ad.hidden = true
    return () => {}
  }
  const sidebar = window.matchMedia(source.media)
  const donations = [byId('donate'), document.querySelector('.footer-link[i18n="donate"]')].filter(Boolean)
  const fallback = {
    big: offline?.ads?.big || serviceRoot + 'Ads/Big.jpg',
    small: offline?.ads?.small || serviceRoot + 'Ads/Small.jpg',
    link: ad.href,
    donate: donations[0]?.href,
  }
  let clockOffset = 0,
    config,
    timer
  function imageUrl(file) {
    if (
      !file?.version ||
      typeof file.name !== 'string' ||
      !/^([a-zA-Z0-9 _.-]|[^\x00-\x7F])+\.(png|jpe?g|webp|gif|avif)$/i.test(file.name)
    )
      return null
    return serviceRoot + '?api=art&file=' + encodeURIComponent(file.name) + '&v=' + encodeURIComponent(file.version)
  }
  // Versioned art is immutable. Use the browser's image cache directly so a
  // stalled Cache Storage operation or a stale blob cannot block the slot.
  let last = ''
  function display() {
    clearTimeout(timer)
    if (!image.isConnected) return
    const now = Date.now() + clockOffset
    const { active, next } = config?.default ? activeAd(config, now) : { active: fallback }
    const wide = sidebar.matches
    const donation = safeLink(config?.default?.donate) || fallback.donate
    for (const link of donations) link.href = donation
    function apply(item, primary) {
      const file = wide ? item.big : item.small
      const src = item === fallback ? file : imageUrl(file)
      const backup = item === config?.default ? fallback : config?.default
      if (!src) return apply(backup, primary)
      const link = wide ? item.bigLink : item.smallLink
      ad.href = safeLink(link || item.link) || fallback.link
      ad.dataset.campaign = item.key && file.version ? item.key + '_' + file.version : ''
      if (last === src) return
      last = src
      loadArt(image, src, () => {
        last = ''
        if (primary && !offline) window.dispatchEvent(new Event('mccag:adError'))
        if (image.isConnected && item !== fallback) apply(backup, false)
      }, primary && !offline)
    }
    apply(active, true)
    if (Number.isFinite(next)) timer = setTimeout(display, Math.min(2147483000, Math.max(25, next - now + 5)))
  }
  // The <picture> breakpoint controls both the chosen image and its destination.
  sidebar.addEventListener('change', display)
  if (!offline) window.addEventListener('online', display)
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
