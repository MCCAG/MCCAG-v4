import { adDisplay } from './ads.js'
import { localContent, refreshFooter, safeLink } from './content.js'
import { serviceRoot } from './environment.js'
import { entryPoint } from './activity.js'
import { models } from './quick.js'
import { post, readJSON, retryable } from './requests.js'

const byId = (id) => document.getElementById(id)
const cacheKey = 'mccag:site:v44:' + serviceRoot
const bundledSections = ['about', 'updates', 'privacy', 'terms', 'siteinfo', 'friends']
const sections = [...bundledSections, 'languages', 'announcement', 'advertising', 'prompts']
const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

function contactEntry(link) {
  const url = safeLink(link.url, true)
  if (!url) return null
  const row = document.createElement('a')
  row.href = url
  row.className = 'contact-row'
  row.dataset.contact = link.type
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
    body.lang = key === 'about' ? dialog.lang : 'zh-CN'
    const doc = data[key]
    const version = data.about?.version || document.querySelector('meta[name="application-version"]')?.content
    if (version) byId('about-version').textContent = 'MCCAG ' + version
    if (!Array.isArray(doc?.sections)) {
      body.textContent = '…'
      return
    }
    for (const item of doc.sections) {
      if (!item) continue
      const block = document.createElement('section')
      if (item.contact) block.id = 'contact-section'
      if (item.team) block.id = 'team-section'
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
  return (value, words) => {
    data = value
    if (words) {
      dialog.lang = document.documentElement.lang
      byId('about-title').textContent = words.aboutUs
      dialog.querySelector('.alert-footer button').textContent = words['btn-confirm']
    }
    if (dialog.open) select(current)
  }
}

// A partial cache must not suppress the next server refresh or stop editor startup.
function usable(key, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rows = (items) => Array.isArray(items) && items.every((row) => row && typeof row === 'object')
  switch (key) {
    case 'siteinfo': return rows(value.team) && !!value.group && !!value.email &&
      (!value.recommendations || rows(value.recommendations))
    case 'friends': return rows(value.items) && value.items.every((f) => !f.nameEn || typeof f.nameEn === 'string')
    case 'advertising': return !!value.default && rows(value.schedule || [])
    case 'languages': return !!value.zh && !!value.en && Object.values(value).every(
      (row) => typeof row?.label === 'string' && typeof row.version === 'string' && row.version.length > 0,
    )
    case 'prompts': return Array.isArray(value.disabled) && value.texts && typeof value.texts === 'object'
    case 'announcement': return true
    default: return rows(value.sections)
  }
}

// A version is valid only alongside usable content. Packaged defaults never go into "known".
export function siteCache(saved) {
  const data = {}, versions = {}
  function merge(changes, stamps) {
    let dirty = false
    for (const key of sections) {
      const stamp = stamps?.[key]
      if (!stamp || typeof stamp !== 'string' || !usable(key, changes?.[key])) continue
      data[key] = changes[key]
      versions[key] = stamp
      dirty = true
    }
    return dirty
  }
  merge(saved?.data, saved?.versions)
  return {
    data, versions, merge,
    complete: () => bundledSections.every((key) => data[key]),
    content: (defaults) => (defaults ? { ...defaults, ...data } : data),
  }
}

export function connectSite(offline, draft) {
  const info = information(),
    ads = adDisplay(offline)
  let saved, base
  if (!offline && !draft) {
    try { saved = JSON.parse(localStorage.getItem(cacheKey)) } catch {}
  }
  const cache = siteCache(saved)
  let locale, latestInput, country, accountLanguage
  // A login or logout can complete before a delayed opening request.
  let sessionRevision = 0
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
    info(data, locale)
    ads(data.advertising, now)
    latest = { data, country, now, version: cache.versions.announcement || data.announcement?.date }
    listener?.(latest)
    return latest
  }
  function update(result, openedAt) {
    const previous = accountLanguage
    if (result.country && openedAt === sessionRevision) accountLanguage = result.accountLanguage ?? null
    const moved = previous !== accountLanguage || (result.country && country !== result.country)
    if (result.country) country = result.country
    const dirty = cache.merge(result.changed, result.versions)
    if (dirty)
      try {
        localStorage.setItem(cacheKey, JSON.stringify(cache))
      } catch {}
    if (Number.isSafeInteger(result.total)) {
      serverTotal = Math.max(result.total, serverTotal)
      count.textContent = String(serverTotal)
    }
    if (dirty || moved || !latest) return render(cache.content(base), result.now)
    ads(cache.data.advertising, result.now)
    // The first sync may only return a clock when the cached content is current.
    if (Number.isFinite(result.now) && !Number.isFinite(latest.now)) {
      latest.now = result.now
      listener?.(latest)
    }
    return latest
  }
  async function fallback() {
    if (base || cache.complete()) return
    base = await readJSON('Resources/Data/SiteFallback.json', { cache: 'no-cache' })
    if (!cache.complete()) render(cache.content(base))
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
      retry: 0,
      bytes: 0,
      active: true,
    }
    checked = Date.now()
    faults.clear()
    const navigation = restored ? 'back_forward' : performance.getEntriesByType?.('navigation')?.[0]?.type
    page.entry = entryPoint(location, document.referrer, navigation)
    const request = { ...message(), known: cache.versions, entry: page.entry }
    // Desktop-mode iPad Safari identifies itself as a Mac. Send only a class hint, once.
    if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) request.tablet = true
    if (document.hidden) request.activity = ['0.H0']
    const openedAt = sessionRevision
    const pending = post('open', request)
      .catch(async (error) => {
        if (!retryable(error)) throw error
        await new Promise((resolve) => setTimeout(resolve, 600))
        if (page.id !== request.id || !page.active) return null
        return post('open', request)
      })
      .then((result) => {
        if (!result || page.id !== request.id) return null
        page.entry = null
        return update(result, openedAt)
      })
    // Rendering the editor never depends on the counter. A late response can still refresh its contents.
    pending.catch(() => { if (page.id === request.id) fault('sync') })
    if (base || cache.complete()) return
    const slow = new Promise((resolve) => setTimeout(resolve, 3500, null))
    Promise.race([pending, slow]).then(fallback, fallback).catch(() => {
      if (!latest) render(cache.data)
    })
  }
  // One compact, typed action list per heartbeat. No form text, file names or pointer trails.
  function track(action, model = '', value = '') {
    if (!page?.active) return
    const slot = !'mslcgethqrzkvynFDPGU'.includes(action)
      ? 0
      : models.indexOf(model) + 1
    const time = message().elapsed
    const item = time.toString(36) + '.' + action + slot + (value ? '.' + value : '')
    if (page.activity.length && (page.activity.length >= 36 || page.bytes + item.length > 6000)) checkpoint()
    page.activity.push(item)
    page.bytes += item.length
  }
  function checkpoint(leaving = false) {
    if (!page?.active) return
    const payload = message()
    // A user can leave before the opening request finishes. The server stores the entry only once.
    if (page.entry) payload.entry = page.entry
    if (page.activity.length) {
      payload.activity = page.activity.splice(0)
      // Only the requeued prefix may already have been stored on a lost response.
      if (page.retry) payload.retry = page.retry
      page.retry = 0
      page.bytes = 0
    }
    page.lastSent = payload.elapsed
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
      .then((response) => {
        if (payload.entry && page.id === payload.id) page.entry = null
        if (check && page.id === payload.id && page.active) update(response)
      })
      .catch((error) => {
        if (!retryable(error) || page.id !== payload.id || !page.active || leaving) return
        if (
          payload.activity &&
          page.activity.length + payload.activity.length <= 36 &&
          page.bytes + JSON.stringify(payload.activity).length < 5800
        ) {
          page.activity.unshift(...payload.activity)
          page.retry += payload.activity.length
          page.bytes += JSON.stringify(payload.activity).length
        }
      })
  }
  function save(model, codes, kind = 'image') {
    if (!page?.active) return
    const payload = { ...message(), save: { id: randomId(), model, kind, codes } }
    // A transport retry reuses its event ID. Two deliberate saves have distinct IDs.
    post('save', payload)
      .catch((error) => retryable(error) ? post('save', payload) : undefined)
      .catch(() => {})
  }
  const faults = new Set()
  function fault(kind, userAction = false) {
    if (!page?.active || (!userAction && (faults.has(kind) || faults.size >= 16))) return
    faults.add(kind)
    track('X', '', kind)
  }
  const client = {
    accountLanguage: () => accountLanguage,
    setAccountLanguage(value) {
      sessionRevision++
      accountLanguage = value
    },
    listen(fn) {
      listener = fn
      if (latest) listener(latest)
    },
    save,
    track,
    fault,
    catalog: () => latestInput?.languages || cache.data.languages,
    prompts: () => latestInput?.prompts || cache.data.prompts,
    translate(words) {
      locale = words
      if (latestInput) render(latestInput)
    },
  }
  if (draft) {
    return {
      ...client, track() {}, fault() {}, save() {},
      preview(data, words, total, now) {
        locale = words
        count.textContent = String(total)
        return render(data, now)
      },
    }
  }
  if (offline) {
    render(offline.content)
    return client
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
  if (Object.keys(cache.data).length) render(cache.data)
  // The community is a separate lazy bundle. Reuse this page's opaque visit key.
  window.addEventListener('mccag:visit', (event) => {
    if (page?.active && event.detail) event.detail.visit = message()
  })
  begin()
  setInterval(() => {
    if (
      !document.hidden &&
      page?.active &&
      (page.activity.length || message().elapsed - (page.lastSent || 0) >= 24000)
    )
      checkpoint()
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
    if (e.persisted) begin(true)
  })
  return client
}
