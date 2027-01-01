import { rigAssets } from './rig-assets.js'
import { needsItemAtlas } from './rig-options.js'
import { $, $$ } from './dom.js'
import { announcements } from './announcements.js'
import { languageController } from './locale.js'
import { spotlight } from './spotlight.js'
import { modelCards } from './model-cards.js'
import { notices } from './notices.js'
import { gestures } from './gestures.js'
import { setupTheme } from './theme.js'
import { menu, syncMenu, closeMenu } from './menus.js'
import { connectSite } from './site.js'
import { bindActivity, editorLink, sourceTag } from './activity.js'
import { saveSnapshot } from './downloads.js'
import { defaults, models, sizes } from './quick.js'
import { editor } from './editor.js'

let prepareShare, starting
const offline = window.MCCAG_OFFLINE
let controlsReady = false
const draft = window.MCCAG_DRAFT
const site = connectSite(offline, draft)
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
const state = {
  skin: null,
  loadItems: ensureItems,
  source: 'mojang',
  model: editorLink(location.hash).model || 'minimal',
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
const initial = Object.fromEntries(models.map((k) => [k, defaults(k)]))
function syncReset() {
  const o = current(), base = initial[state.model]
  const different = Object.keys(base).some((key) => {
    // Localized waiting text and an unused upload rotation are not edits.
    if (key === 'waitText' || (key === 'imageAngle' && !o.image)) return false
    const a = base[key], b = o[key]
    if (!Array.isArray(a)) return a !== b
    return !Array.isArray(b) || a.length !== b.length || a.some((v, i) => v !== b[i])
  })
  const caption = state.model === 'chibi' && (state.format !== 'GIF' || o.legacyCaption || o.percentCaption)
  $('#reset').toggleAttribute('data-changed', !!(different || caption))
}
const isMotion = () => state.model === 'chibi' && current().animate
const isAnimation = () => isMotion() && state.format !== 'PNG'
let words = {},
  sample,
  requestId = 0
let wordLanguage, lastPolicy, disabled = new Set()
function t(key, options) {
  const policy = site.prompts()
  if (options?.original || !policy || typeof words[key] !== 'string') return words[key]
  if (lastPolicy !== policy) {
    lastPolicy = policy
    disabled = new Set(policy.disabled)
  }
  if (disabled.has(key)) return ''
  const text = policy.texts?.[wordLanguage]?.[key]
  return typeof text === 'string' ? text : words[key]
}
const { notify, finishProgress, clearTransient } = notices(t, site)
const languages = languageController({ site, offline, apply: applyLanguage, clearTransient })
let galleryModule, galleryStyle
async function openGallery(code, destination = '', customBackground = false) {
  const trigger = code ? $('#share-publish') : $('#gallery-open')
  if (trigger.getAttribute('aria-busy') === 'true') return
  trigger.setAttribute('aria-busy', 'true')
  try {
    if (!offline && !galleryStyle) {
      galleryStyle = new Promise((resolve, reject) => {
        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = 'studio/gallery.css?v=410'
        link.onload = resolve
        link.onerror = () => { link.remove(); galleryStyle = null; reject(Error('style')) }
        document.head.append(link)
      })
    }
    galleryModule ||= import('./gallery.js')
    const [gallery, ready] = await Promise.all([galleryModule, startEditor(), galleryStyle])
    if (!ready || (code && !$('#share-dialog').open)) return
    const context = {
      t, state, sample, menu, syncMenu, closeMenu, session: languages.session, apply: applyCommunity,
      offline, backgroundCode: customBackground ? code : '',
      activity: (key) => site.track('Z', '', key), fault: site.fault,
    }
    if (code) $('#share-dialog').close()
    gallery.browse(context, code || '', destination)
  } catch (e) {
    galleryModule = null
    // The global resource listener has already reported a failed stylesheet.
    if (e.message !== 'style') site.fault('galleryOpen')
    notify(t('failed'), true)
  } finally {
    trigger.removeAttribute('aria-busy')
  }
}
function applyLanguage(data, lang) {
  wordLanguage = lang
  words = data
  $('#language').value = lang
  $$('[i18n]').forEach((n) => {
    const label = t(n.getAttribute('i18n'))
    if (typeof label === 'string') n.textContent = label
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
  $('.brand').title = t('retryLoading')
  cards.translate()
  for (const o of Object.values(state.all)) o.waitText = t('wait')
  if (controlsReady) rebuild(true)
}
function metadata() {
  syncReset()
  syncMotion()
  const i = models.indexOf(state.model)
  const name = t('modelNames')[state.model]
  $('#activeName').textContent = name
  $('#mini').setAttribute('aria-label', t('expand') + ' · ' + name)
  $('#large').setAttribute('aria-label', name)
  output('.restore').hidden = !state.skin || state.skin === sample
  output('.preview').setAttribute('aria-label', name)
  output('.stage').classList.toggle('interactive', !!state.skin && state.model === 'rig')
  const url = cards.creditURL(i),
    credit = $('#credit')
  if (url) credit.href = url
  else credit.removeAttribute('href')
  credit.querySelector('span').textContent = cards.creditLabel(i)
  credit.dataset.tip = t('float-tips-' + state.model) || cards.creditLabel(i)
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

const assets = rigAssets(
  () => state.engine,
  offline,
  () => {
    site.fault('resource')
    notify(t('failed'), true)
  },
)
state.prepareRig = assets.prepare
async function ensureItems() {
  if (state.itemsReady) return true
  if (!(await assets.items())) return false
  if (!state.itemsReady && state.model === 'rig' && needsItemAtlas(current())) refresh()
  state.itemsReady = true
  return true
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
  const c = state.engine.render(state.skin, state.model, current(), length, {
    phase: state.phase,
    quick,
    interactive: true,
    outputSize: isAnimation() ? state.gifSize : state.pngSize,
  })
  const target = output('.preview')
  if (target.width !== length) target.width = target.height = length
  state.engine.paint(target, c)
  if (document.body.classList.contains('static-mode')) {
    document.body.classList.remove('static-mode')
    document.dispatchEvent(new Event('mccag:ready'))
  }
  if (!queryBusy && target.closest('.stage')?.classList.contains('loading')) busy(false)
  if (zoomed) state.engine.paint($('#large canvas'), c)
  if (!$('#mini').hidden) state.engine.paint($('#mini canvas'), c)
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
  if (quick) syncReset()
  else metadata()
  refresh(quick)
}
function rebuild(keep = false) {
  metadata()
  if (state.model === 'rig' && state.skin && needsItemAtlas(current())) ensureItems()
  editor($('#controls'), state, t, updateControls, notify, keep)
  if (state.skin) refresh()
}
function useSkin(skin, identity = null, personal = false) {
  const firstSample = !state.skin && skin === sample
  state.usingSample = skin === sample
  state.personalSkin = personal && !state.usingSample
  state.identity = identity
  state.skin = skin
  refreshCards()
  rebuild(firstSample)
}
function shareSnapshot(options = current()) {
  const format = isAnimation() ? state.format : 'PNG'
  return {
    model: state.model,
    // Java UUIDs survive renames. Keep the friendly name in the UI and the stable ID in the payload.
    identity: state.identity?.uuid ? { ...state.identity, name: state.identity.uuid } : state.identity,
    options,
    format,
    size: isAnimation() ? state.gifSize : state.pngSize,
    phase: state.phase,
  }
}
// Shared codes and seasonal outfits use the same controls. Only a share replaces skin and size.
function setPreset(model, options, format) {
  state.all[model] = { ...options, waitText: t('wait') }
  state.tab = 'style'
  state.part = 'model'
  state.armorPart = 'armorSet'
  state.itemPage = null
  state.poseDraft = ''
  if (model === 'chibi') {
    state.format = options.animate ? format : 'GIF'
    state.paused = format === 'PNG' || matchMedia('(prefers-reduced-motion: reduce)').matches
  }
}
// A gallery look changes the styling. A generated player, skin-site result or local PNG
// belongs to the editor until explicitly restored. Opening several works never pins the first one.
function applyCommunity(work, previewSkin) {
  const own = state.personalSkin
  // The community already accounts for the apply action. It is not a share-code import.
  return applyShare({ ...work, code: null, identity: own ? state.identity : work.identity },
    own ? state.skin : previewSkin, own)
}
async function applyShare({ model, options, format, size, identity, phase, code }, previewSkin = null, personal = false) {
  if (model === 'rig' && !(await assets.prepare(options))) return
  if (code) site.track('l', model, code)
  const same =
    identity?.method === 'website' && state.identity && ['method', 'name', 'host'].every((k) => identity[k] === state.identity[k])
  closeMenu()
  source(identity?.method || (personal ? 'upload' : 'mojang'))
  if (identity?.method === 'website') {
    $('#webPlayer').value = identity.name
    $('#host').value = identity.host
  } else if (!personal || identity) $('#player').value = identity?.name || ''
  state.model = model
  setPreset(model, options, format)
  state.phase = phase
  state[format === 'PNG' ? 'pngSize' : 'gifSize'] = size
  if (!identity || same || previewSkin) {
    ++requestId
    queryBusy = false
    busy(false)
    useSkin(previewSkin || (same ? state.skin : sample), identity, previewSkin ? personal : same && state.personalSkin)
    notify(t('loaded'))
    return
  }
  useSkin(sample)
  return acquire(() => state.engine.lookup(identity.method, identity.uuid || identity.name, identity.host, identity), identity, true)
}
function updateModel(model, message = null, phase = 0) {
  if (state.model === model && message === null) return
  if (state.model !== model) site.track('m', model)
  state.model = model
  busy(true)
  state.phase = phase
  rebuild()
  if (state.skin) {
    const note = $('.notification-list .model-change')
    if (note) note.remove()
    const messageNode = notify(message ?? t('modelSwitched').replace('{model}', t('modelNames')[model]))
    messageNode?.classList.add('model-change')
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
const cards = modelCards(t, icon)
const featured = spotlight({
  state, t, notify, start: startEditor, stage: () => output('.stage'), narrow,
  clicked: (key) => site.track('K', '', key),
  activate({model, options, format, phase}, activityCode) {
    // Use the entire published look, never the author's identity or export resolution.
    setPreset(model, options, format)
    site.track('P', model, activityCode)
    updateModel(model, t('seasonApplied') ?? t('loaded'), phase)
  },
})
function refreshCards() {
  cards.refresh(state.skin, sample, narrow.matches, state.engine?.banner, state.model)
}

function setupButtons() {
  $('#gallery-open').onclick = () => openGallery()
  cards.bind(updateModel)
  $('.brand').onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    location.reload()
  }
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
        prepareShare({ ...shareSnapshot(), skin: state.identity ? state.skin : sample })()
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
    gestures(el('preview'), state, site, updateControls)
  }
  $('#close').onclick = () => $('#large').close()
  $('#large').onclick = (e) => {
    const d = e.currentTarget
    if (e.target !== d) return
    const r = d.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close()
  }
}
let queryBusy = false
function busy(value) {
  $$('.generate-button').forEach((b) => (b.disabled = value))
  $$('.stage, #mini').forEach((n) => {
    n.classList.toggle('loading', value)
    n.setAttribute('aria-busy', String(value))
  })
}
async function acquire(task, identity = null, fromShare = false) {
  const id = ++requestId
  const origin = sourceTag(identity?.method || 'upload')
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
      skinBlocked: 'account',
      lookupInvalid: 'format',
      rateError: 'rate',
      proxyError: 'proxy',
      timeoutError: 'timeout',
      network: 'timeout',
      fileError: 'file',
      skinSize: 'file',
    }
    site.track('x', '', origin)
    site.fault(codes[e.message] || 'proxy', true)
    const key = codes[e.message] ? e.message : 'proxyError'
    notify(t(key), true)
    return
  } finally {
    if (id === requestId) {
      queryBusy = false
      if (!skin) busy(false)
    }
  }
  if (id !== requestId) return
  if (fromShare && identity?.method === 'mojang') $('#player').value = identity.name
  useSkin(skin, identity, true)
  site.track('o', '', origin)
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
      const image = await engine.loadImage(offline?.skin || 'Resources/Default.png')
      const skin = engine.readSkin(image)
      prepareShare = engine.sharePanel(
        t,
        applyShare,
        (model, codes, kind) =>
          kind === 'share' ? site.track('s', model, codes[0]) : site.save(model, codes, kind),
        () => {
          site.track('i')
          site.fault('share')
        },
        openGallery,
      )
      state.engine = engine
      sample = skin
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
  if (!offline && !draft) bindActivity(site, state)
  for (const page of pages) {
    page.querySelector('form').onsubmit = async (e) => {
      e.preventDefault()
      const method = page.dataset.page
      if (method === 'upload') {
        site.track('g', state.model, sourceTag(method))
        if (!uploaded) return $('#skinFile').click()
        if (!(await enableEngine())) return
        return acquire(() => state.engine.localFile(uploaded, 'skin'))
      }
      const name = page.querySelector('.text-input').value.trim()
      site.track('g', state.model, sourceTag(name ? method : 'sample'))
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
      const host = method === 'website' ? state.engine.normalizeHost($('#host').value) : ''
      const identity = { method, name, host }
      acquire(() => state.engine.lookup(method, name, host, identity), identity)
    }
  }
  let uploaded
  const accept = (file) => {
    if (!file) return
    if (file.size > 10 * 1024 * 1024 || !/image\/png/i.test(file.type)) {
      site.track('x', '', sourceTag('upload'))
      site.fault('file', true)
      return notify(t('fileError'), true)
    }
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
let exporting = false
async function download(allViews = false) {
  if (exporting || !state.skin || (allViews && state.model !== 'rig')) return
  const { skin, engine } = state
  const snapshot = shareSnapshot()
  const buttons = $$('.downloads button, [data-share]')
  const label = t('exporting')
  exporting = true
  buttons.forEach((b) => (b.disabled = true))
  try {
    await saveSnapshot({
      engine, skin, snapshot, allViews, prepareShare, site,
      prepareRig: assets.prepare,
      progress: (value) => label && notify(label + ' ' + value, false, true),
    })
  } catch {
    site.fault('save', true)
    notify(t('failed'), true)
  } finally {
    finishProgress()
    exporting = false
    buttons.forEach((b) => (b.disabled = false))
  }
}
state.saveAll = () => download(true)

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
    if (mobile.matches && state.skin) state.engine.paint(node.querySelector('canvas'), output('.preview'))
  }
  mobile.addEventListener('change', show)
  show()
}
// Stop rendering GIF frames while both previews are out of view.
let motionTimer
let visiblePreviews
function motionVisible() {
  return !visiblePreviews || visiblePreviews.size || $('#large').open
}
if ('IntersectionObserver' in window) {
  const visible = new Set()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
      }
      visiblePreviews = visible
      syncMotion()
    },
    { rootMargin: '64px' },
  )
  $$('.stage, #mini, #large').forEach((n) => observer.observe(n))
}
function syncMotion() {
  if (!state.skin || state.paused || document.hidden || document.querySelector('.gallery-dialog[open]') || !isMotion() || !motionVisible()) {
    clearInterval(motionTimer)
    motionTimer = null
    return
  }
  if (motionTimer) return
  let last = performance.now()
  motionTimer = setInterval(() => {
    if (document.hidden || state.paused || !isMotion() || !motionVisible()) return syncMotion()
    const time = performance.now(),
      o = current(),
      { duration, snapPhase } = state.engine,
      previous = state.phase
    state.phase = (previous + (Math.min(180, time - last) * o.speed) / duration(o.motion, o.pixelated)) % 1
    last = time
    // Classic GIF poses can hold the same frame across several timer ticks.
    if (o.pixelated !== false || snapPhase(o, previous) !== snapPhase(o, state.phase)) refresh()
  }, 50)
}
async function init() {
  const { initial, select, resolve } = languages
  $('#language').onchange = (e) => select(e.target.value).catch(() => notify(t('failed'), true))
  const renderReady = enableEngine()
  refreshCards()
  if (draft) draft.localize(applyLanguage)
  else await initial()
  setupButtons()
  document.addEventListener('gallery-visibility', syncMotion)
  const updateAnnouncement = announcements()
  setupInputs()
  function followLink() {
    const link = editorLink(location.hash)
    if (link.model) updateModel(link.model)
    if (link.source) source(link.source)
  }
  followLink()
  window.addEventListener('hashchange', followLink)
  miniPreview()
  controlsReady = true
  if (!sample) rebuild()
  narrow.addEventListener('change', () => {
    refreshCards()
    rebuild()
  })
  if (await renderReady) {
    if (!state.skin) useSkin(sample)
    else if (!drawing) rebuild()
  } else $('#start-failure').hidden = false
  const destination = new URLSearchParams(location.search).get('inspiration')
  if (!offline && ['mine', 'featured', 'history'].includes(destination)) openGallery('', destination)
  if (draft) return draft.attach({ site, featured, updateAnnouncement, applyLanguage, startEditor, state })
  site.listen(({ data, version, country, now }) => {
    featured.update(data.siteinfo, now)
    if (!resolve(data.languages, country)) return
    updateAnnouncement(data.announcement, version)
  })
}
init().catch((e) => {
  if (draft) draft.failed()
  site.fault('startup')
  $('#start-failure').hidden = false
  notify(t('failed') ?? '请通过 HTTP 访问本站，或直接打开离线版 HTML。', true, true)
})

if (!draft) setupTheme()
