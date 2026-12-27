import { defaults as languageDefaults } from './catalog.js'
import { serviceRoot } from './environment.js'
import { menu, syncMenu, closeMenu } from './menus.js'
import { connectSite } from './site.js'
import { defaults, models, sizes } from './quick.js'
import { editor, syncRange } from './editor.js'
let setItems,
  sharePanel,
  makeCode,
  presets,
  setView,
  banner,
  readSkin,
  render,
  paint,
  loadImage,
  lookup,
  localFile,
  png,
  gif,
  saveFile,
  duration,
  apng,
  viewsZip,
  prepareShare,
  starting

const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const offline = window.MCCAG_OFFLINE
const site = connectSite(offline)
const paths = {
  link: 'M14 4h6v6M20 4l-9 9m-1-8H4v15h15v-6',
  up: 'M5 16v4h14v-4M12 4v12M7 9l5-5 5 5',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  reset: 'M3 10a9 9 0 1 1 1 7m-1-13v6h6',
  close: 'M5 5l14 14M5 19 19 5',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4v16l13-8Z',
}
function icon(id) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[id] +
    '"/></svg>'
  )
}
// Each source keeps its own inputs, preview and actions while the full page is sliding.
const pages = $$('.generator-content > .tab-panel')
const output = (selector) => $('#active-content ' + selector)
for (const page of pages) {
  page.querySelector('form').append($('#generatorActions').content.cloneNode(true))
  page.append($('#generatorOutput').content.cloneNode(true))
  page.querySelector('.resolution').replaceChildren(...sizes.map((n) => new Option(n + ' px', n)))
}
$$('select').forEach(menu)
$$('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
const references = [
  ['https://www.bilibili.com/video/BV1rB4y1F7dW/'],
  [null],
  ['https://www.youtube.com/watch?v=2_VWUkZH06g'],
  ['https://sss.1m3.jp/', 'SkinSprite Studio'],
  ['https://dot-chibiko.chabo.tokyo/', 'Dot Chibiko'],
  ['https://mcskins.top/avatar-maker', 'MCSkins'],
]
const state = {
  skin: null,
  source: 'mojang',
  model: 'minimal',
  tab: 'style',
  part: 'model',
  all: Object.fromEntries(models.map((k) => [k, defaults(k)])),
  paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
  phase: 0,
  format: 'GIF',
  pngSize: 1024,
  gifSize: 512,
}
const current = () => state.all[state.model]
const isMotion = () => state.model === 'chibi' && current().animate
const isAnimation = () => isMotion() && state.format !== 'PNG'
let words = {},
  sample,
  languageSerial = 0,
  requestId = 0,
  progressNotice,
  announcement
const t = (key) => words[key]
function storage(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(key)
    if (val === null) localStorage.removeItem(key)
    else localStorage.setItem(key, val)
  } catch {}
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function dismissNotice(node) {
  if (!node?.isConnected || node.dataset.closing) return
  node.dataset.closing = '1'
  if (reduced() || !node.animate) return node.remove()
  node
    .animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], {
      duration: 150,
      fill: 'forwards',
    })
    .finished.finally(() => node.remove())
}
function finishProgress() {
  dismissNotice(progressNotice)
  progressNotice = null
}
function placeNotices() {
  const host = $('.notification-list')
  if (host?.childElementCount) {
    const bottom = $('.header-bar')?.getBoundingClientRect().bottom || 0
    host.style.setProperty('--notice-top', Math.max(0, Math.ceil(bottom)) + 12 + 'px')
  }
}
window.addEventListener('resize', placeNotices)
window.addEventListener('scroll', placeNotices, { passive: true })
function notify(message, error = false, sticky = false) {
  const host = $('.notification-list')
  const node = (sticky && progressNotice) || document.createElement('li')
  const content = node.firstElementChild || document.createElement('p')
  content.textContent = message || t('failed') || '加载失败'
  node.className = error ? 'error' : 'success'
  if (node.isConnected) return
  if (error && [t('fileError'), t('skinSize')].includes(message)) site.fault('file')
  for (const old of [...host.children])
    if (old !== progressNotice && old.textContent === content.textContent) old.remove()
  node.append(content)
  host.append(node)
  placeNotices()
  while (host.childElementCount > 3)
    ([...host.children].find((n) => n !== progressNotice) || host.firstElementChild).remove()
  if (!reduced() && node.animate)
    node.animate(
      [
        { transform: 'translateY(-8px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 220, easing: 'ease-out' },
    )
  if (sticky) progressNotice = node
  else setTimeout(() => dismissNotice(node), error ? 4900 : 2700)
}
let manualChoice, lastShownStamp
let languageToken = '',
  selectedLang = ''
async function language(lang) {
  const catalog = site.catalog()
  if (catalog && !catalog[lang]) lang = lang.startsWith('zh') ? 'zh' : 'en'
  const version = catalog?.[lang]?.version || languageDefaults[lang]
  const stamp = lang + '@' + version
  if (stamp === languageToken) return
  const seq = ++languageSerial
  const key = 'mccag:i18n:44:' + lang
  let data = offline?.languages?.[lang]
  let local
  try {
    local = JSON.parse(storage(key))
  } catch {}
  if (!data && local?.version === version && local?.data?.modelNames) data = local.data
  if (!data) {
    const built = languageDefaults[lang] === version
    const url = built
      ? 'Resources/Data/Languages/' + lang + '.json?v=' + version
      : serviceRoot + '?api=language&lang=' + encodeURIComponent(lang) + '&v=' + version
    try {
      const response = await fetch(url, { cache: 'force-cache', credentials: 'omit' })
      if (!response.ok) throw Error('language')
      data = await response.json()
      if (!data?.modelNames) throw Error('language')
      storage(key, JSON.stringify({ version, data }))
    } catch (e) {
      site.fault('language')
      if (seq !== languageSerial) return
      if (local?.data?.modelNames) data = local.data
      else if (lang !== 'en') return language('en')
      else throw e
    }
  }
  // A returning tab may still have the six-view dictionary before the first site sync.
  if (!data.armorNames || data.viewNames?.length !== 9) {
    const builtIn = languageDefaults[lang] ? lang : 'en'
    const url = 'Resources/Data/Languages/' + builtIn + '.json?v=' + languageDefaults[builtIn]
    const fresh = await fetch(url, { cache: 'force-cache' }).then((r) => r.json()).catch(() => null)
    if (!fresh?.armorNames) {
      if (lang !== 'en') return language('en')
      throw Error('language')
    }
    const views = fresh.viewNames.map((v, i) => data.viewNames?.[i] || v)
    data = { ...fresh, ...data, viewNames: views }
  }
  if (seq !== languageSerial) return
  if (selectedLang && selectedLang !== lang) {
    for (const n of $$('.notification-list li')) if (n !== progressNotice) n.remove()
  }
  words = data
  selectedLang = lang
  languageToken = stamp
  document.documentElement.lang = lang === 'jp' ? 'ja' : lang
  $('#language').value = lang
  $$('[i18n]').forEach((n) => {
    const label = t(n.getAttribute('i18n'))
    if (label) n.textContent = label
  })
  $$('[i18n-placeholder]').forEach((n) => {
    n.placeholder = t(n.getAttribute('i18n-placeholder'))
    n.setAttribute('aria-label', n.placeholder)
  })
  if ($('#uploadButton').title) $('#uploadButton').textContent = $('#uploadButton').title
  for (const key of ['expand', 'restore']) {
    $$('.' + key).forEach((b) => {
      b.title = t(key)
      b.setAttribute('aria-label', t(key))
    })
  }
  $$('.resolution').forEach((el) => el.setAttribute('aria-label', t('sizeLabel')))
  $$('.format').forEach((el) => el.setAttribute('aria-label', t('formatLabel')))
  $('#language').setAttribute('aria-label', t('language-alt'))
  syncMenu($('#language'))
  $('#mini').title = t('expand')
  $('#theme-switch').title = t('themeSwitch')
  $('#theme-switch').setAttribute('aria-label', t('themeSwitch'))
  $('#announce').title = t('news')
  $('#announce').setAttribute('aria-label', t('news'))
  $('#language-switch').title = t('language-alt')
  updateModelCards()
  for (const o of Object.values(state.all)) o.waitText = t('wait')
  if (document.querySelector('[data-model]')) rebuild(true)
  site.translate(words)
}
function metadata() {
  syncMotion()
  const i = models.indexOf(state.model)
  const name = t('modelNames')[state.model]
  $('#activeName').textContent = name
  $('#mini').setAttribute('aria-label', t('expand') + ' · ' + name)
  $('#large').setAttribute('aria-label', name)
  output('.restore').hidden = !state.skin || state.skin === sample
  output('.preview').setAttribute('aria-label', name)
  output('.stage').classList.toggle('interactive', !!state.skin && state.model === 'rig')
  const [url] = references[i],
    credit = $('#credit')
  if (url) credit.href = url
  else credit.removeAttribute('href')
  credit.querySelector('span').textContent = creditLabel(i)
  credit.dataset.tip = t('float-tips-' + state.model) || creditLabel(i)
  credit.querySelector('i').hidden = !url
  $$('[data-model]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.model === state.model))
  $$('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === state.tab))
  slideEditor()
  const motion = isMotion(),
    gifMode = isAnimation()
  output('.format').hidden = !motion
  output('.format').value = motion ? state.format : 'PNG'
  output('.play').hidden = !motion || !state.skin
  output('.play').innerHTML = icon(state.paused ? 'play' : 'pause')
  output('.play').title = t(state.paused ? 'play' : 'pause')
  const res = output('.resolution')
  res.value = gifMode ? state.gifSize : state.pngSize
  syncMenu(res)
  syncMenu(output('.format'))
}

function creditLabel(i) {
  const source = references[i][1]
  return source
    ? t('inspired') + (document.documentElement.lang === 'zh' ? '：' : ' · ') + source
    : t('model-' + models[i] + '-inspiration')
}
function updateModelCards() {
  for (const card of $$('[data-model]')) {
    card.querySelector('b').textContent = t('modelNames')[card.dataset.model]
  }
  $$('.inspiration').forEach((link, i) => {
    const label = creditLabel(i)
    const author = references[i][1] || label.split(/[：:]/).pop().trim()
    const prefix = document.createElement('span')
    prefix.className = 'credit-prefix'
    prefix.textContent = label.slice(0, -author.length)
    link.querySelector('span').replaceChildren(prefix, author)
    link.classList.toggle('long', author.length > 14)
    link.dataset.tip = t('float-tips-' + models[i]) || label
    if (link.href) link.setAttribute('aria-label', label)
  })
}
let bannerTicket = 0
let sampleDir = ''
function thumbnails() {
  const skin = state.skin,
    compact = narrow.matches,
    example = !skin || skin === sample
  const dir = 'Resources/Previews/' + (compact ? 'mobile/' : 'pc/')
  if (example && sampleDir === dir) return
  sampleDir = example ? dir : ''
  const ticket = ++bannerTicket
  const cards = $$('[data-model]')
  for (const card of cards) card.setAttribute('aria-busy', 'true')
  function finish(card, url) {
    if (ticket !== bannerTicket) return
    if (url) card.style.setProperty('--art', 'url("' + url + '")')
    else card.style.removeProperty('--art')
    card.removeAttribute('aria-busy')
  }
  function load(card, url) {
    const image = new Image()
    image.onload = () => finish(card, url)
    image.onerror = () => finish(card)
    image.src = url
  }
  if (example) {
    for (const card of cards)
      load(card, new URL(dir + card.dataset.model + '-card.webp', document.baseURI).href)
    return
  }
  const list = [state.model, ...models.filter((m) => m !== state.model)]
  function next() {
    if (ticket !== bannerTicket || !list.length) return
    const model = list.shift(),
      item = $('[data-model="' + model + '"]')
    try {
      load(item, banner(skin, model, compact))
    } catch {
      finish(item)
    }
    if (list.length) requestAnimationFrame(next)
  }
  requestAnimationFrame(next)
}
let itemPromise
async function ensureItems() {
  if (!state.engine || state.itemsReady) return
  itemPromise ??= loadImage(offline?.items || 'Resources/Items.png')
    .then((img) => {
      setItems(img)
      state.itemsReady = true
    })
    .catch(() => {
      site.fault('resource')
      itemPromise = null
    })
  await itemPromise
}
let drawing = 0,
  fast = false,
  qualityTimeout
function draw(quick = false) {
  if (!state.skin) return
  const zoomed = $('#large').open,
    length =
      state.model === 'rig'
        ? quick
          ? 340
          : zoomed
            ? 1200
            : 800
        : state.model === 'chibi'
          ? 640
          : state.model === 'sprite'
            ? 800
            : 1000
  const c = render(state.skin, state.model, current(), length, { phase: state.phase, quick, outputSize: isAnimation() ? state.gifSize : state.pngSize })
  const target = output('.preview')
  if (target.width !== length) target.width = target.height = length
  paint(target, c)
  document.body.classList.remove('static-mode')
  if (!queryBusy && target.closest('.stage')?.classList.contains('loading')) busy(false)
  if (zoomed) paint($('#large canvas'), c)
  if (!$('#mini').hidden) paint($('#mini canvas'), c)
}
function refresh(quick = false) {
  if (!state.skin) return
  fast = quick === true
  clearTimeout(qualityTimeout)
  if (fast && state.model === 'rig') qualityTimeout = setTimeout(() => refresh(), 130)
  if (!drawing)
    drawing = requestAnimationFrame(() => {
      drawing = 0
      draw(fast)
    })
}
function updateControls(quick = false) {
  if (!quick) metadata()
  refresh(quick)
}
function rebuild(keep = false) {
  metadata()
  if (state.model === 'rig' && state.skin && !state.itemsReady && !itemPromise)
    ensureItems().then(() => {
      // Static item tiles share the atlas. Do not detach active joint controls
      // or close their menu when a late image finishes loading.
      if (state.model === 'rig' && state.itemsReady) refresh()
    })
  editor($('#controls'), state, t, updateControls, notify, keep)
  if (state.skin) refresh()
}
function useSkin(skin, identity = null) {
  const firstSample = !state.skin && skin === sample
  state.usingSample = skin === sample
  state.identity = identity
  state.skin = skin
  thumbnails()
  rebuild(firstSample)
}
function shareSnapshot(options = current()) {
  const format = isAnimation() ? state.format : 'PNG'
  return {
    model: state.model,
    identity: state.identity,
    options,
    format,
    size: isAnimation() ? state.gifSize : state.pngSize,
    phase: state.phase,
  }
}
async function applyShare({ model, options, format, size, identity, phase, code }) {
  site.track('l', model, code)
  const same =
    identity && state.identity && ['method', 'name', 'host'].every((k) => identity[k] === state.identity[k])
  closeMenu()
  source(identity?.method || 'mojang')
  if (identity?.method === 'website') {
    $('#webPlayer').value = identity.name
    $('#host').value = identity.host
  } else $('#player').value = identity?.name || ''
  state.model = model
  state.all[model] = { ...options, waitText: t('wait') }
  state.tab = 'style'
  state.part = 'model'
  state.itemPage = null
  state.poseDraft = ''
  state.phase = phase
  if (model === 'chibi') {
    state.format = options.animate ? format : 'GIF'
    state.paused = format === 'PNG' || matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  state[format === 'PNG' ? 'pngSize' : 'gifSize'] = size
  if (!identity || same) {
    ++requestId
    queryBusy = false
    busy(false)
    if (model === 'rig') await ensureItems()
    useSkin(same ? state.skin : sample, identity)
    notify(t('loaded'))
    return
  }
  useSkin(sample)
  return acquire(() => lookup(identity.method, identity.name, identity.host, true), identity, true)
}
function updateModel(model) {
  if (state.model === model) return
  site.track('m', model)
  state.model = model
  busy(true)
  state.phase = 0
  rebuild()
  if (state.skin) {
    const note = $('.notification-list .model-change')
    if (note) note.remove()
    notify(t('modelSwitched').replace('{model}', t('modelNames')[model]))
    $('.notification-list').lastElementChild.classList.add('model-change')
  }
}
function slide(track, index) {
  track.style.setProperty('--page', index)
  Array.from(track.children).forEach((child, i) => {
    child.inert = index !== i
    child.setAttribute('aria-hidden', String(index !== i))
    child.classList.toggle('active', i === index)
  })
}
function source(method) {
  if (state.source === method) return
  closeMenu()
  const i = pages.findIndex((p) => p.dataset.page === method)
  state.source = method
  $$('[data-source]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.source === method))
  $('#sources').style.setProperty('--active', i)
  $('#active-content').removeAttribute('id')
  pages[i].id = 'active-content'
  slide($('.generator-content'), i)
  metadata()
  if (state.skin) refresh()
}
function slideEditor() {
  const i = state.tab === 'style' ? 0 : 1
  $('#tabs').style.setProperty('--active', i)
  const panel = $('[data-editor="' + state.tab + '"] .controls')
  if (panel.id === 'controls') return
  closeMenu()
  $('#controls').removeAttribute('id')
  panel.id = 'controls'
  slide($('.editor-content'), i)
}
function edit(tab, shortcut = false) {
  if (state.tab !== tab) {
    state.tab = tab
    rebuild()
  }
  if (shortcut) {
    $('#controls').closest('.settings-body').scrollTop = 0
    if (narrow.matches)
      $('.settings').scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    else $('#tabs [aria-pressed=true]').focus({ preventScroll: true })
  }
}
const narrow = matchMedia('(max-width:980px)')
function attachTip(link) {
  const tip = $('#tips')
  const hide = () => (tip.hidden = true)
  function show(x, y) {
    if (!link.dataset.tip) return
    tip.textContent = link.dataset.tip
    tip.hidden = false
    tip.style.left =
      Math.max(6, Math.min(x + 10, document.documentElement.clientWidth - tip.offsetWidth - 8)) + 'px'
    tip.style.top = Math.max(6, Math.min(y + 10, window.innerHeight - tip.offsetHeight - 8)) + 'px'
  }
  function follow(e) {
    if (e.pointerType === 'touch') {
      const bounds = link.getBoundingClientRect()
      show(bounds.left, bounds.top - 56)
    } else show(e.clientX, e.clientY)
  }
  link.onpointerenter = link.onpointermove = link.onpointerdown = follow
  link.onfocus = () => {
    if (!link.matches(':focus-visible')) return
    const bounds = link.getBoundingClientRect()
    show(bounds.left, bounds.bottom)
  }
  link.onblur = link.onpointercancel = link.onpointerleave = link.onclick = hide
}
function setupButtons() {
  attachTip($('#credit'))
  const container = $('#models')
  models.forEach((model, i) => {
    const card = document.createElement('div')
    card.className = 'model-card'
    const b = document.createElement('button')
    b.className = 'model'
    b.dataset.model = model
    b.innerHTML = '<span class="thumb" aria-hidden="true"></span><b></b>'
    b.onclick = () => updateModel(model)
    const link = document.createElement(references[i][0] ? 'a' : 'span')
    if (references[i][0]) {
      link.href = references[i][0]
      link.target = '_blank'
      link.rel = 'noopener'
    }
    link.className = 'inspiration'
    link.innerHTML = '<span></span>' + (references[i][0] ? icon('link') : '')
    attachTip(link)
    if (!references[i][0]) link.addEventListener('click', b.onclick)
    card.append(b, link)
    container.append(card)
  })
  updateModelCards()
  $$('[data-source]').forEach((b) => (b.onclick = () => source(b.dataset.source)))
  $$('[data-tab]').forEach((b) => (b.onclick = () => edit(b.dataset.tab)))
  $$('[data-edit]').forEach(
    (b) =>
      (b.onclick = async () => {
        if (!state.skin && !(await startEditor())) return
        edit(b.dataset.edit, true)
      }),
  )
  $$('[data-share]').forEach(
    (b) =>
      (b.onclick = async () => {
        if (!state.skin && !(await startEditor())) return
        if (drawing) await new Promise(requestAnimationFrame)
        closeMenu()
        prepareShare({ ...shareSnapshot(), preview: output('.preview') })()
      }),
  )
  $('#reset').onclick = () => {
    state.itemPage = null
    state.poseDraft = ''
    state.all[state.model] = { ...defaults(state.model), waitText: t('wait') }
    state.part = 'model'
    state.phase = 0
    if (state.model === 'chibi') state.format = 'GIF'
    rebuild()
    notify(t('resetDone'))
  }
  for (const page of pages) {
    const el = (key) => page.querySelector('.' + key)
    el('play').onclick = () => {
      state.paused = !state.paused
      metadata()
    }
    el('format').onchange = (e) => {
      state.format = e.target.value
      metadata()
      refresh()
    }
    el('resolution').onchange = (e) => {
      state[isAnimation() ? 'gifSize' : 'pngSize'] = Number(e.target.value)
      if (state.model === 'chibi') refresh()
    }
    el('expand').onclick = () => {
      $('#large').showModal()
      refresh()
    }
    el('save').onclick = async () => {
      if (state.skin || (await startEditor())) download()
    }
    el('restore').onclick = () => {
      requestId++
      queryBusy = false
      busy(false)
      useSkin(sample)
      notify(t('sampleRestored'))
    }
    gestures(el('preview'))
  }
  $('#language').onchange = (e) => {
    manualChoice = e.target.value
    storage('language', e.target.value)
    language(e.target.value).catch(() => notify(t('failed'), true))
  }
  $('#close').onclick = () => $('#large').close()
  $('#large').onclick = (e) => {
    const d = e.currentTarget
    if (e.target !== d) return
    const r = d.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close()
  }
  const dialog = $('#alert-dialog')
  $('#announce').onclick = showAnnouncement
  dialog.oncancel = (e) => e.preventDefault()
  dialog.querySelector('form').onsubmit = () => {
    const optOut = $('#dont-show-again')
    if (optOut.checked) storage('announcement', announcement.stamp)
    else if (storage('announcement') === announcement.stamp) storage('announcement', null)
    optOut.checked = false
    $('#announce').classList.remove('unread')
  }
}
function showAnnouncement() {
  if (!announcement || $('#alert-dialog').open) return
  closeMenu()
  $('#announcement-title').textContent = announcement.title
  $('#message').textContent = announcement.content.replace(/<\/?br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  $('#dont-show-again').checked = storage('announcement') === announcement.stamp
  $('#alert-dialog').showModal()
}
let queryBusy = false
function busy(value) {
  $$('.generate-button').forEach((b) => (b.disabled = value))
  $$('.stage').forEach((n) => {
    n.classList.toggle('loading', value)
    n.setAttribute('aria-busy', String(value))
  })
}
async function acquire(task, identity = null, fromShare = false) {
  const id = ++requestId
  queryBusy = true
  busy(true)
  let skin
  try {
    skin = await task()
  } catch (e) {
    if (id !== requestId) return
    const codes = {
      offlineError: 'offline',
      minecraftError: 'minecraft',
      siteError: 'site',
      invalidHost: 'host',
      missing: 'input',
      lookupFailed: 'account',
      lookupInvalid: 'format',
      rateError: 'rate',
      proxyError: 'proxy',
      timeoutError: 'timeout',
      fileError: 'file',
      skinSize: 'file',
    }
    site.fault(codes[e.message] || 'proxy')
    const key = codes[e.message] ? e.message : 'proxyError'
    notify(t(key), true)
    return
  } finally {
    if (id === requestId) {
      queryBusy = false
      busy(false)
    }
  }
  if (id !== requestId) return
  useSkin(skin, identity)
  site.track('o', state.model)
  notify(t(fromShare ? 'loaded' : identity ? 'generated' : 'skinUploaded'))
  return true
}
// Start one renderer and share its decoded sample between all controls.
async function enableEngine() {
  if (sample) return true
  if (!starting)
    starting = (async () => {
      busy(true)
      const engine = await import('./engine.js')
      ;({
        setItems,
        sharePanel,
        makeCode,
        presets,
        setView,
        banner,
        readSkin,
        render,
        paint,
        loadImage,
        lookup,
        localFile,
        png,
        gif,
        saveFile,
        duration,
        apng,
        viewsZip,
      } = engine)
      const im = await loadImage(offline?.skin || 'Resources/Default.png')
      state.engine = engine
      sample = readSkin(im)
      prepareShare = sharePanel(
        (key) => t(key),
        applyShare,
        (model, codes, kind) => kind === 'share' ? site.track('s', model, codes[0]) : site.save(model, codes, kind),
        () => {
          site.track('i')
          site.fault('share')
        },
      )
      document.addEventListener('visibilitychange', syncMotion)
      return true
    })()
      .catch(() => {
        starting = null
        site.fault('engine')
        notify(t('failed'), true)
        return false
      })
      .finally(() => {
        if (!sample) busy(false)
      })
  return starting
}
async function startEditor() {
  if (!(await enableEngine())) return false
  if (!state.skin) {
    useSkin(sample)
  }
  return true
}
function setupInputs() {
  const actions = {
    'share-copy': 'c',
    'share-paste': 'p',
    reset: 'r',
    announce: 'A',
    'about-open': 'I',
    'theme-switch': 'T',
    donate: 'd',
  }
  function click(e) {
    const b = e.target.closest('button,a')
    if (!b) return
    const key =
      actions[b.id] ||
      (b.id === 'sponsor'
        ? b.querySelector('source') && matchMedia(b.querySelector('source').media).matches
          ? 'a'
          : 'b'
        : null) ||
      { mojang: 'j', website: 'w', upload: 'u' }[b.dataset.source] ||
      { style: 't', bg: 'h' }[b.dataset.edit || b.dataset.tab] ||
      (b.hasAttribute('data-info')
          ? 'I'
          : b.matches('.expand')
            ? 'z'
            : b.matches('.restore')
              ? 'q'
              : b.matches('.save')
                ? 'G'
                : b.matches('.play')
                  ? 'n'
                  : b.matches('[i18n="donate"]')
                    ? 'd'
                    : b.closest('#controls')
                      ? b.hasAttribute('data-choice')
                        ? 'P'
                        : state.tab === 'bg'
                          ? 'v'
                          : 'k'
                      : null)
    if (b.dataset.friend) return site.track('J', '', b.dataset.friend)
    if (b.matches('.community,.contact-jump,#contact-section a')) return site.track('C')
    if (b.dataset.info)
      return site.track({ updates: 'W', terms: 'R', privacy: 'Y', about: 'N' }[b.dataset.info] || 'I')
    if (typeof key === 'string')
      site.track(key, state.model, b.id === 'sponsor' ? b.dataset.campaign || '' : '')
  }
  document.addEventListener('click', click, true)
  document.addEventListener(
    'auxclick',
    (e) => {
      if (e.button === 1 && e.target.closest('a')) click(e)
    },
    true,
  )
  document.addEventListener(
    'change',
    ({ target: b }) => {
      if (b.matches('.format') && ['PNG', 'GIF', 'APNG'].includes(b.value))
        site.track('F', state.model, b.value)
      else if (b.matches('.resolution') && sizes.includes(Number(b.value)))
        site.track('D', state.model, b.value)
      else if (b.id === 'language') site.track('L')
      else if (b.closest('#controls'))
        site.track(b.type === 'file' ? 'U' : state.tab === 'bg' ? 'v' : 'k', state.model)
    },
    true,
  )
  for (const page of pages) {
    page.querySelector('form').onsubmit = async (e) => {
      e.preventDefault()
      const method = page.dataset.page
      site.track('g', state.model)
      if (method === 'upload') {
        if (!uploaded) return $('#skinFile').click()
        if (!(await enableEngine())) return
        return acquire(() => localFile(uploaded, 'skin'))
      }
      const name = page.querySelector('.text-input').value.trim()
      if (!name) {
        ++requestId
        queryBusy = false
        if (!(await enableEngine())) return
        if (state.skin !== sample) useSkin(sample)
        else refresh()
        site.track('e', state.model)
        notify(t('sampleOK'))
        return
      }
      if (!(await enableEngine())) return
      const host =
        method === 'website'
          ? $('#host')
              .value.trim()
              .replace(/^https?:\/\//i, '')
              .replace(/\/+$/, '')
              .replace(/:443$/, '')
              .toLowerCase()
          : ''
      acquire(() => lookup(method, name, host), { method, name, host })
    }
  }
  let uploaded
  const accept = (file) => {
    if (!file) return
    if (file.size > 10 * 1024 * 1024 || !/image\/png/i.test(file.type)) return notify(t('fileError'), true)
    site.track('f', state.model)
    uploaded = file
    $('#uploadButton').textContent = file.name
    $('#uploadButton').title = file.name
  }
  $('#uploadButton').onclick = () => $('#skinFile').click()
  $('#skinFile').onchange = (e) => {
    accept(e.target.files[0])
    e.target.value = ''
  }
  for (const node of $$('#uploader, .stage')) {
    node.ondragover = (e) => {
      e.preventDefault()
      output('.stage').classList.add('dragging')
    }
    node.ondragleave = () => output('.stage').classList.remove('dragging')
    node.ondrop = (e) => {
      e.preventDefault()
      output('.stage').classList.remove('dragging')
      source('upload')
      accept(e.dataTransfer.files[0])
    }
  }
}
function gestures(c) {
  const points = new Map()
  const clamp = (n, l, h) => Math.max(l, Math.min(h, n))
  const wrap = (v) => ((Math.round(v) + 540) % 360) - 180
  const distance = () => {
    const [p, q] = [...points.values()]
    return Math.hypot(p.x - q.x, p.y - q.y)
  }
  function update(o) {
    for (const input of $$('#controls input[type=range]')) {
      const key = input.dataset.key
      if (key.startsWith('axis')) {
        if (state.part === 'model') syncRange(input, o.model[+key.slice(-1)])
      } else if (['scale', 'dx', 'dy'].includes(key)) syncRange(input, o[key])
    }
    refresh(true)
  }
  let rotateAfter = 0
  c.onpointerdown = (e) => {
    if (!state.skin || state.model !== 'rig') return
    if (e.pointerType === 'touch') rotateAfter = points.size ? Infinity : performance.now() + 180
    site.track('y', state.model)
    c.setPointerCapture(e.pointerId)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  c.onpointermove = (e) => {
    if (state.model !== 'rig' || !points.has(e.pointerId)) return
    const prev = points.get(e.pointerId),
      dx = e.clientX - prev.x,
      dy = e.clientY - prev.y,
      o = current()
    const dist = points.size > 1 ? distance() : 0
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dist > 0) o.scale = clamp(Math.round((o.scale * distance()) / dist), 30, 250)
    if (e.shiftKey || e.buttons === 2 || points.size > 1) {
      const k = 100 / c.clientWidth / points.size
      o.dx = clamp(o.dx + dx * k, -70, 70)
      o.dy = clamp(o.dy + dy * k, -70, 70)
    } else {
      if (e.pointerType === 'touch' && performance.now() < rotateAfter) return
      o.model[1] = wrap(o.model[1] + (dx * 180) / c.clientWidth)
      o.model[0] = wrap(o.model[0] - (dy * 180) / c.clientWidth)
    }
    update(o)
  }
  c.onlostpointercapture =
    c.onpointerup =
    c.onpointercancel =
      (e) => {
        if (points.delete(e.pointerId)) refresh()
      }
  c.oncontextmenu = (e) => {
    if (state.model === 'rig') e.preventDefault()
  }
  c.addEventListener(
    'wheel',
    (e) => {
      if (!state.skin || state.model !== 'rig') return
      e.preventDefault()
      const o = current()
      o.scale = clamp(o.scale - Math.sign(e.deltaY) * 5, 30, 250)
      update(o)
    },
    { passive: false },
  )
}
let exporting = false
async function download() {
  if (exporting || !state.skin) return
  const o = structuredSettings(current()),
    skin = state.skin,
    model = state.model,
    animated = isAnimation(),
    transparent = o.shape === 'clear',
    format = animated ? state.format : 'PNG'
  exporting = true
  $$('.downloads button, [data-share]').forEach((b) => (b.disabled = true))
  try {
    const showSaved = prepareShare(shareSnapshot(o), true)
    let blob
    if (animated) {
      const label = t('exporting')
      const encode = format === 'APNG' ? apng : gif
      blob = await encode(
        skin,
        o,
        state.gifSize,
        transparent,
        (v) => notify(label + ' ' + Math.round(v * 100) + '%', false, true),
        png,
      )
    } else blob = await png(render(skin, model, o, state.pngSize, { transparent, phase: state.phase }))
    const pose =
      model === 'chibi'
        ? o.animate
          ? o.motion
          : o.still
        : model === 'sprite'
          ? o.pose
          : model === 'rig'
            ? 'view' + (o.view + 1)
            : ''
    const filename = ['MCCAG', model, pose, transparent ? 'transparent' : ''].filter(Boolean).join('-')
    const downloadName = filename + '.' + format.toLowerCase()
    saveFile(blob, downloadName)
    showSaved(blob, downloadName)
  } catch (e) {
    site.fault('save')
    notify(t('failed'), true)
  } finally {
    finishProgress()
    exporting = false
    $$('.downloads button, [data-share]').forEach((b) => (b.disabled = false))
  }
}
state.saveAll = async () => {
  if (exporting || state.model !== 'rig') return
  exporting = true
  $$('.downloads button, [data-share]').forEach((b) => (b.disabled = true))
  try {
    const skin = state.skin,
      o = structuredSettings(current()),
      n = state.pngSize
    const snapshot = shareSnapshot(o)
    const codes = presets.map((_, index) => makeCode({ ...snapshot, options: setView({ ...o }, index) }))
    const blob = await viewsZip(
      skin,
      o,
      n,
      (v) => notify(t('exporting') + ' ' + Math.round(v * codes.length) + ' / ' + codes.length, false, true),
      png,
    )
    saveFile(blob, 'MCCAG-3D-' + n + 'px.zip')
    import('./short.js').then(({ issueCodes }) => issueCodes(codes)).catch(() => codes)
      .then((tokens) => site.save('rig', tokens, 'zip'))
  } catch (e) {
    site.fault('save')
    notify(t('failed'), true)
  } finally {
    finishProgress()
    exporting = false
    $$('.downloads button, [data-share]').forEach((b) => (b.disabled = false))
  }
}
function structuredSettings(options) {
  return Object.fromEntries(
    Object.entries(options).map(([key, v]) => [key, Array.isArray(v) ? v.slice() : v]),
  )
}
function miniPreview() {
  const node = $('#mini')
  const mobile = matchMedia('(max-width: 720px)')
  node.onclick = () =>
    output('.stage').scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  const show = () => {
    node.hidden = !mobile.matches
    if (mobile.matches && state.skin) paint(node.querySelector('canvas'), output('.preview'))
  }
  mobile.addEventListener('change', show)
  show()
}
let motionTimer
function syncMotion() {
  if (!state.skin || state.paused || document.hidden || !isMotion()) {
    clearInterval(motionTimer)
    motionTimer = null
    return
  }
  if (motionTimer) return
  let last = performance.now()
  motionTimer = setInterval(() => {
    if (document.hidden || state.paused || !isMotion()) return syncMotion()
    const time = performance.now(),
      o = current()
    state.phase = (state.phase + (Math.min(180, time - last) * o.speed) / duration(o.motion, o.pixelated)) % 1
    last = time
    refresh()
  }, 50)
}
function languageAt(country, list) {
  if (!country || country === 'ZZ') return 'en'
  const known = {
    CN: 'zh',
    HK: 'zh',
    MO: 'zh',
    TW: 'zh',
    JP: 'jp',
    KR: 'ko',
    KP: 'ko',
    FR: 'fr',
    MC: 'fr',
    DE: 'de',
    AT: 'de',
    LI: 'de',
  }
  let primary = known[country]
  try {
    primary ||= new Intl.Locale('und-' + country).maximize().language
  } catch {}
  return (
    [primary + '-' + country.toLowerCase(), primary, primary === 'ja' ? 'jp' : 'en', 'en'].find(
      (k) => list[k],
    ) || 'en'
  )
}
async function init() {
  let preference = storage('language')
  const preferred = preference || storage('mccag:auto-language') || 'en'
  const supported = [...$('#language').options].map((o) => o.value)
  const renderReady = enableEngine()
  await language(site.catalog()?.[preferred] || supported.includes(preferred) ? preferred : 'en')
  setupButtons()
  setupInputs()
  thumbnails()
  rebuild()
  miniPreview()
  narrow.addEventListener('change', () => {
    thumbnails()
    rebuild()
  })
  if (await renderReady) {
    if (!state.skin) useSkin(sample)
  } else $('#start-failure').hidden = false
  site.listen(({ data, version, country }) => {
    const list = data.languages
    if (list) {
      const select = $('#language')
      const old = select.value
      const names = Object.entries(list)
      if (
        names.map(([k, v]) => k + v.label).join('|') !==
        [...select.options].map((o) => o.value + o.text).join('|')
      ) {
        select.replaceChildren(...names.map(([k, v]) => new Option(v.label, k)))
        select.value = list[old] ? old : 'en'
        syncMenu(select)
      }
      const manual = manualChoice || preference
      const picked = country ? languageAt(country, list) : preferred
      if (country && !manual) storage('mccag:auto-language', picked)
      const target = list[manual] ? manual : list[picked] ? picked : 'en'
      if (target + '@' + list[target]?.version !== languageToken) {
        language(target).catch(() => site.fault('language'))
        return
      }
      if (!country && !manual && !offline) return
    }
    const next = data.announcement
    if (!next && !document.documentElement.lang.startsWith('zh')) $('#alert-dialog').close()
    if (!next?.title || !next.content || next.enabled === false) {
      $('#announce').hidden = true
      announcement = null
      if ($('#alert-dialog').open) $('#alert-dialog').close()
      return
    }
    $('#announce').hidden = false
    if (announcement?.stamp === version) return
    announcement = { ...next, stamp: version }
    const hidden = storage('announcement')
    if (hidden === next.date) storage('announcement', version)
    const unread = hidden !== next.date && hidden !== version
    $('#announce').classList.toggle('unread', unread)
    if ($('#alert-dialog').open) {
      $('#announcement-title').textContent = announcement.title
      $('#message').textContent = announcement.content
        .replace(/<\/?br\s*\/?>/gi, '\n')
        .replace(/<[^>]*>/g, '')
      $('#dont-show-again').checked = !unread
    } else if (unread && lastShownStamp !== version && !$('dialog[open]')) {
      lastShownStamp = version
      showAnnouncement()
    }
  })
}
init().catch((e) => {
  site.fault('startup')
  $('#start-failure').hidden = false
  notify(t('failed') || '请通过 HTTP 访问本站，或直接打开离线版 HTML。', true, true)
})

// A manual choice lasts until the next local 07:00 / 20:00 boundary or reload.
function setupTheme() {
  const root = document.documentElement,
    button = $('#theme-switch')
  let period,
    busy = false
  function apply(night) {
    root.dataset.theme = night ? 'night' : 'day'
    button.setAttribute('aria-pressed', String(night))
    document.querySelector('meta[name="theme-color"]').content = night ? '#16253c' : '#ffffff'
  }
  function clock() {
    const now = new Date(),
      h = now.getHours()
    const boundary = new Date(now)
    boundary.setHours(h < 7 ? -4 : h < 20 ? 7 : 20, 0, 0, 0)
    if (period !== +boundary) apply(h < 7 || h >= 20)
    period = +boundary
  }
  clock()
  setInterval(clock, 30000)
  document.addEventListener('visibilitychange', clock)
  button.onclick = async () => {
    if (busy) return
    const next = root.dataset.theme !== 'night'
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(next)
    const box = button.getBoundingClientRect()
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))
    const circle = (r) => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'
    const timing = { duration: 510, easing: 'cubic-bezier(.2,.65,.25,1)' }
    busy = true
    try {
      if (document.startViewTransition) {
        const change = document.startViewTransition(() => apply(next))
        await change.ready
        root.animate(
          { clipPath: [circle(0), circle(radius)] },
          { ...timing, pseudoElement: '::view-transition-new(root)' },
        )
        await change.finished
      } else {
        // Older engines can still show the circular reveal without duplicating the editor.
        const veil = document.createElement('div')
        veil.className = 'theme-veil'
        veil.style.background = next ? '#0e182b' : '#fff'
        document.body.append(veil)
        try {
          await veil.animate({ clipPath: [circle(0), circle(radius)] }, { ...timing, fill: 'forwards' })
            .finished
          apply(next)
          await veil.animate({ opacity: [1, 0] }, { duration: 140 }).finished
        } finally {
          veil.remove()
        }
      }
    } catch {
      apply(next)
    } finally {
      busy = false
    }
  }
}
setupTheme()
