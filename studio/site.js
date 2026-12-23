import { serviceRoot } from './environment.js'

const byId = (id) => document.getElementById(id)
const cacheKey = 'mccag:site:v4:' + serviceRoot
const sections = ['announcement', 'about', 'updates', 'privacy', 'terms', 'advertising']
const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

function safeLink(value, mail = false) {
  try {
    const u = new URL(value)
    return ['https:', 'http:'].includes(u.protocol) || (mail && u.protocol === 'mailto:') ? u.href : null
  } catch {
    return null
  }
}
function information() {
  const dialog = byId('about-dialog'),
    body = byId('about-panel'),
    tabs = [...dialog.querySelectorAll('[data-info]')]
  let current = 'about',
    data = {}
  function select(key) {
    current = key
    for (const tab of tabs) {
      const active = key === tab.dataset.info
      const title = data[tab.dataset.info]?.title
      if (document.documentElement.lang.startsWith('zh') && title) tab.textContent = title
      tab.tabIndex = active ? 0 : -1
      tab.setAttribute('aria-selected', String(active))
      if (active) body.setAttribute('aria-labelledby', tab.id)
    }
    body.replaceChildren()
    const doc = data[key]
    byId('about-version').textContent = 'MCCAG ' + (data.about?.version || 'V4.2')
    if (!Array.isArray(doc?.sections)) {
      body.textContent = '…'
      return
    }
    for (const item of doc.sections) {
      if (!item) continue
      const block = document.createElement('section')
      if (item.heading) {
        const heading = document.createElement('h3')
        heading.textContent = item.heading
        block.append(heading)
      }
      if (item.text) {
        const p = document.createElement('p')
        p.textContent = item.text
        block.append(p)
      }
      if (Array.isArray(item.links)) {
        const links = document.createElement('div')
        links.className = 'about-links'
        for (const l of item.links) {
          const href = safeLink(l?.url, true)
          if (!href) continue
          const a = document.createElement('a')
          a.href = href
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
          a.textContent = l.label || href
          links.append(a)
        }
        block.append(links)
      }
      body.append(block)
    }
    body.scrollTop = 0
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => select(tab.dataset.info)
    tab.onkeydown = (e) => {
      const n = tabs.length
      const next = { Home: 0, End: n - 1, ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n }[e.key]
      if (typeof next !== 'number') return
      e.preventDefault()
      select(tabs[next].dataset.info)
      tabs[next].focus()
    }
  })
  byId('about-open').onclick = () => {
    select('about')
    dialog.showModal()
  }
  return (value) => {
    data = value
    if (dialog.open) select(current)
  }
}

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
function adDisplay(offline) {
  const ad = byId('sponsor'),
    donate = byId('donate'),
    foot = document.querySelector('.footer-link[i18n="donate"]')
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
    return serviceRoot + 'Ads/' + encodeURIComponent(file.name) + '?v=' + encodeURIComponent(file.version)
  }
  function display() {
    clearTimeout(timer)
    const now = Date.now() + clockOffset
    const { active, next } = config?.default ? activeAd(config, now) : { active: fallback }
    function apply(item) {
      const imageBig = imageUrl(item.big)
      const imageSmall = imageUrl(item.small)
      const valid = imageBig && imageSmall
      if (!valid && item !== fallback && item !== config.default) return apply(config.default)
      const link = sidebar.matches ? item.bigLink : item.smallLink
      const srcset = valid ? imageBig : fallback.big
      const src = valid ? imageSmall : fallback.small
      small.onerror = valid ? () => apply(item === config.default ? fallback : config.default) : null
      small.classList.toggle('shared-art', Boolean(valid && imageBig === imageSmall))
      if (big.srcset !== srcset) big.srcset = srcset
      if (small.getAttribute('src') !== src) small.src = src
      ad.href = (valid && safeLink(link || item.link)) || fallback.link
      foot.href = donate.href = (valid && safeLink(item.donate)) || fallback.donate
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
    config = ads
    if (serverTime) clockOffset = serverTime - Date.now()
    display()
  }
}

function readCache() {
  try {
    const value = JSON.parse(localStorage.getItem(cacheKey))
    if (value?.data && value.versions) return value
  } catch {}
  return { data: {}, versions: {} }
}

async function post(action, payload, keepalive = true) {
  // A simple text/plain POST works with both fetch and sendBeacon without a CORS preflight.
  const response = await fetch(serviceRoot + '?api=' + action, {
    method: 'POST',
    credentials: 'omit',
    body: JSON.stringify(payload),
    cache: 'no-store',
    keepalive,
  })
  if (!response.ok) throw Error('Site service ' + response.status)
  return response.json()
}

export function connectSite(offline) {
  const info = information(),
    ads = adDisplay(offline)
  const cache = readCache()
  if (offline) ads(null)
  else if (cache.data.advertising) ads(cache.data.advertising)
  let page,
    latest,
    listener,
    serverTotal = 0
  const count = byId('visit-total')
  function render(data, now) {
    info(data)
    ads(data.advertising, now)
    latest = { data, version: cache.versions.announcement || data.announcement?.date }
    listener?.(latest)
    return latest
  }
  let checking = false
  function updateLink(result) {
    if (checking) return
    if (result?.mcgifDue && !document.hidden) {
      checking = true
      post('mcgif', {}, false)
        .then((checked) => {
          byId('mcgif-link').hidden = !checked.mcgif
        })
        .catch(() => {})
        .finally(() => {
          checking = false
        })
    }
    if (typeof result?.mcgif === 'boolean') byId('mcgif-link').hidden = !result.mcgif
  }
  function update(result) {
    updateLink(result)
    let dirty = false
    for (const key of sections) {
      if (!result.changed?.[key] || !result.versions?.[key]) continue
      cache.data[key] = result.changed[key]
      cache.versions[key] = result.versions[key]
      dirty = true
    }
    if (dirty)
      try {
        localStorage.setItem(cacheKey, JSON.stringify(cache))
      } catch {}
    if (Number.isSafeInteger(result.total)) {
      serverTotal = Math.max(result.total, serverTotal)
      count.textContent = String(serverTotal)
    }
    return render(cache.data, result.now)
  }
  async function fallback() {
    let base = offline?.content
    if (!base && !cache.data.about) {
      try {
        base = await (await fetch('Resources/Data/SiteFallback.json')).json()
      } catch {}
    }
    return render({ ...base, ...cache.data })
  }
  function message() {
    return {
      id: page.id,
      opened: page.opened,
      elapsed: Math.max(0, Math.round(performance.now() - page.origin)),
    }
  }
  function begin(restored = false) {
    page = {
      id: randomId(),
      opened: restored ? Date.now() : Math.round(performance.timeOrigin),
      origin: restored ? performance.now() : 0,
      active: true,
    }
    const request = { ...message(), known: cache.versions }
    const pending = post('open', request)
      .catch(async () => {
        if (page.id !== request.id || !page.active) return null
        await new Promise((resolve) => setTimeout(resolve, 600))
        return post('open', request)
      })
      .then((result) => (result && page.id === request.id ? update(result) : null))
    // Rendering the editor never depends on the counter. A late response can still refresh its contents.
    const slow = new Promise((resolve) => setTimeout(resolve, 3500, null))
    Promise.race([pending, slow])
      .then(
        (value) => value || fallback(),
        () => fallback(),
      )
      .catch(() => {})
  }
  function checkpoint(leaving = false) {
    if (!page?.active) return
    const payload = message()
    if (leaving && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(serviceRoot + '?api=stay', JSON.stringify(payload))) return
      } catch {}
    }
    post('stay', payload)
      .then(updateLink)
      .catch(() => {})
  }
  function save(model, codes, kind = 'image') {
    if (!page?.active) return
    const payload = { ...message(), save: { id: randomId(), model, kind, codes } }
    // A transport retry reuses its event ID. Two deliberate saves have distinct IDs.
    post('save', payload)
      .catch(() => post('save', payload))
      .catch(() => {})
  }
  begin()
  setInterval(() => {
    if (!document.hidden) checkpoint()
  }, 30000)
  document.addEventListener('visibilitychange', () => {
    checkpoint(document.hidden)
  })
  window.addEventListener('pagehide', () => {
    checkpoint(true)
    page.active = false
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) begin(true)
  })
  return {
    listen(fn) {
      listener = fn
      if (latest) listener(latest)
    },
    save,
  }
}
