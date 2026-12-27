import { localContent, refreshFooter } from './content.js'
import { serviceRoot } from './environment.js'

const byId = (id) => document.getElementById(id)
const cacheKey = 'mccag:site:v44:' + serviceRoot
const sections = [
  'siteinfo',
  'friends',
  'languages',
  'announcement',
  'about',
  'updates',
  'privacy',
  'terms',
  'advertising',
]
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
function contactEntry(link) {
  const url = safeLink(link.url, true)
  if (!url) return null
  const row = document.createElement('a')
  row.href = url
  row.className = 'contact-row'
  row.target = '_blank'
  row.rel = 'noopener noreferrer'
  const icons = {
    group:
      'M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M16 4a3.5 3.5 0 0 1 0 6.5M17 14a4 4 0 0 1 4 4v2',
    qq: 'M4 8h5l10-4v16L9 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM6 16l1 5h4l-1-4M9 8v8M22 10v4',
    mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 7 9-7',
  }
  const icon = document.createElement('i')
  icon.innerHTML =
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[link.type] +
    '"/></svg>'
  const copy = document.createElement('span'),
    title = document.createElement('b'),
    note = document.createElement('small'),
    value = document.createElement('span')
  title.textContent = link.title
  note.textContent = link.note
  value.textContent = link.name
  value.className = 'contact-value'
  copy.append(title, note)
  row.append(icon, copy, value)
  return row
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
      if (title) tab.textContent = title
      tab.tabIndex = active ? 0 : -1
      tab.setAttribute('aria-selected', String(active))
      if (active) body.setAttribute('aria-labelledby', tab.id)
    }
    body.replaceChildren()
    const doc = data[key]
    byId('about-version').textContent = 'MCCAG ' + (data.about?.version || 'V4.6')
    if (!Array.isArray(doc?.sections)) {
      body.textContent = '…'
      return
    }
    for (const item of doc.sections) {
      if (!item) continue
      const block = document.createElement('section')
      if (item.contact) block.id = 'contact-section'
      if (item.heading) {
        const heading = document.createElement('h3')
        heading.textContent = item.heading
        block.append(heading)
      }
      if (item.text) {
        const p = document.createElement('p')
        const pieces = item.text.split('联系方式')
        if (['privacy', 'terms'].includes(key) && pieces.length > 1) {
          const a = document.createElement('a')
          a.href = '#contact-section'
          a.textContent = '联系方式'
          a.className = 'contact-jump'
          a.onclick = (e) => {
            e.preventDefault()
            select('about')
            const target = byId('contact-section')
            target?.scrollIntoView({ block: 'nearest' })
            target?.querySelector('a')?.focus({ preventScroll: true })
          }
          p.append(pieces[0], a, pieces.slice(1).join('联系方式'))
        } else p.textContent = item.text
        block.append(p)
      }
      if (Array.isArray(item.links) && item.links.length) {
        const links = document.createElement('div')
        links.className = 'about-links'
        for (const l of item.links) {
          if (item.contact) {
            const entry = contactEntry(l)
            if (entry) links.append(entry)
            continue
          }
          if (['terms', 'privacy'].includes(key) && (l?.url === '#contact' || l?.url?.startsWith('mailto:')))
            continue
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
import { loadArt } from './media.js'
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
  // Cache just the artwork actually displayed. Cache Storage is optional on locked-down browsers.
  const db = 'mccag:ads:v1'
  let serial = 0,
    last = '',
    blob
  async function artwork(file, direct) {
    if (!window.caches || !direct) return direct
    const url =
      serviceRoot +
      '?api=art&file=' +
      encodeURIComponent(file.name) +
      '&v=' +
      encodeURIComponent(file.version)
    try {
      const store = await caches.open(db)
      let response = await store.match(url)
      if (!response) {
        response = await fetch(url, { credentials: 'omit', cache: 'force-cache' })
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
    config = ads
    if (serverTime) clockOffset = serverTime - Date.now()
    if (!last || was !== ads || Math.abs(previousOffset - clockOffset) > 1000) display()
  }
}

function readCache() {
  try {
    const value = JSON.parse(localStorage.getItem(cacheKey))
    if (value?.data && value.versions) {
      const versions = {}
      for (const key of sections) {
        if (value.data[key] && typeof value.versions[key] === 'string') versions[key] = value.versions[key]
      }
      return { data: value.data, versions }
    }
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
  let locale, latestInput, country
  let page,
    latest,
    listener,
    serverTotal = 0
  const count = byId('visit-total')
  let checked = Date.now()
  function render(data, now) {
    latestInput = data
    refreshFooter(data, locale, safeLink)
    data = localContent(data, locale)
    info(data)
    ads(data.advertising, now)
    latest = { data, country, version: cache.versions.announcement || data.announcement?.date }
    listener?.(latest)
    return latest
  }
  function updateLink() {}
  function update(result) {
    updateLink(result)
    const moved = result.country && country !== result.country
    if (result.country) country = result.country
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
    if (dirty || moved || !latest) return render(cache.data, result.now)
    ads(cache.data.advertising, result.now)
    return latest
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
      activity: [],
      bytes: 0,
      active: true,
    }
    checked = Date.now()
    const request = { ...message(), known: cache.versions }
    if(document.hidden)request.activity=['0.H0']
    const pending = post('open', request)
      .catch(async () => {
        if (page.id !== request.id || !page.active) return null
        await new Promise((resolve) => setTimeout(resolve, 600))
        return post('open', request)
      })
      .then((result) => (result && page.id === request.id ? update(result) : null))
    // Rendering the editor never depends on the counter. A late response can still refresh its contents.
    pending.catch(() => fault('sync'))
    if (latest) {
      pending.catch(() => {})
      return
    }
    const slow = new Promise((resolve) => setTimeout(resolve, 3500, null))
    Promise.race([pending, slow])
      .then(
        (value) => value || fallback(),
        () => fallback(),
      )
      .catch(() => {})
  }
  // One compact, typed action list per heartbeat. No form text, file names or pointer trails.
  function track(action, model = '', value = '') {
    if (!page?.active) return
    const slot = !'mslcgethqrzkvynFDPGU'.includes(action)
      ? 0
      : ['minimal', 'vintage', 'side', 'sprite', 'chibi', 'rig'].indexOf(model) + 1
    const time = message().elapsed
    const item = time.toString(36) + '.' + action + slot + (value ? '.' + value : '')
    if (page.activity.length && (page.activity.length >= 36 || page.bytes + item.length > 6000)) checkpoint()
    page.activity.push(item)
    page.bytes += item.length
  }
  function checkpoint(leaving = false) {
    if (!page?.active) return
    const payload = message()
    if (page.activity.length) {
      payload.activity = page.activity.splice(0)
      page.bytes = 0
    }
    page.lastSent=payload.elapsed
    const check = !leaving && Date.now() - checked >= 300000
    if (check) {
      payload.known = cache.versions
      checked = Date.now()
    }
    if (leaving && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(serviceRoot + '?api=stay', JSON.stringify(payload))) return
      } catch {}
    }
    post('stay', payload)
      .then(check ? update : updateLink)
      .catch(() => {
        if (page.id !== payload.id || !page.active || leaving) return
        if (
          payload.activity &&
          page.activity.length + payload.activity.length <= 36 &&
          page.bytes + JSON.stringify(payload.activity).length < 5800
        ) {
          page.activity.unshift(...payload.activity)
          page.bytes += JSON.stringify(payload.activity).length
        }
      })
  }
  function save(model, codes, kind = 'image') {
    if (!page?.active) return
    const payload = { ...message(), save: { id: randomId(), model, kind, codes } }
    // A transport retry reuses its event ID. Two deliberate saves have distinct IDs.
    post('save', payload)
      .catch(() => post('save', payload))
      .catch(() => {})
  }
  const faults = new Set()
  function fault(kind) {
    if (!page?.active || faults.has(kind) || faults.size >= 16) return
    faults.add(kind)
    track('X', '', kind)
  }
  window.addEventListener(
    'error',
    (e) => {
      const src = e.target?.currentSrc || e.target?.src || e.target?.href
      if (src && !String(src).startsWith(location.origin + '/')) return
      fault(e.target === window ? 'script' : 'resource')
    },
    true,
  )
  window.addEventListener('unhandledrejection', () => fault('script'))
  window.addEventListener('mccag:adError', () => fault('ad'))
  window.addEventListener('offline', () => fault('offline'))
  if (offline) render(offline.content)
  else if (Object.keys(cache.data).length) render(cache.data)
  if (!offline) begin()
  setInterval(() => {
    if (!document.hidden && page?.active && (page.activity.length || message().elapsed-(page.lastSent||0)>=24000)) checkpoint()
  }, 30000)
  document.addEventListener('visibilitychange', () => {
    track(document.hidden ? 'H' : 'B')
    checkpoint(document.hidden)
  })
  window.addEventListener('pagehide', () => {
    track('E')
    checkpoint(true)
    if (page) page.active = false
  })
  window.addEventListener('pageshow', (e) => {
    if (!offline && e.persisted) begin(true)
  })
  return {
    listen(fn) {
      listener = fn
      if (latest) listener(latest)
    },
    save,
    track,
    fault,
    catalog: () => latestInput?.languages || cache.data.languages,
    translate(words) {
      locale = words
      if (latestInput) render(latestInput)
    },
  }
}
