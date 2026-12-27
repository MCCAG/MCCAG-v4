import { rigAssets } from './rig-assets.js'
import { needsItemAtlas } from './rig-options.js'
import { $, $$, storage } from './dom.js'
import { languageController } from './locale.js'
import { spotlight } from './spotlight.js'
import { modelCards } from './model-cards.js'
import { notices } from './notices.js'
import { gestures } from './gestures.js'
import { setupTheme } from './theme.js'
import { menu, syncMenu, closeMenu } from './menus.js'
import { connectSite } from './site.js'
import { defaults, models, sizes } from './quick.js'
import { editor } from './editor.js'
let sharePanel,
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

const offline = window.MCCAG_OFFLINE
const linkedModel = () => /^#model=(minimal|vintage|side|sprite|chibi|rig)$/.exec(location.hash)?.[1]
const linkedSource = () => /^#source=(mojang|upload|website)$/.exec(location.hash)?.[1]
let controlsReady = false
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
const state = {
  skin: null,
  loadItems: ensureItems,
  source: 'mojang',
  model: linkedModel() || 'minimal',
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
  requestId = 0,
  announcement
const t = (key) => words[key]
const { notify, finishProgress, clearTransient } = notices(t, site)
let lastShownStamp
function applyLanguage(data, lang) {
  words = data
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
  cards.translate()
  for (const o of Object.values(state.all)) o.waitText = t('wait')
  if (controlsReady) rebuild(true)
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
  if (!state.engine || state.itemsReady) return
  if (await assets.items()) {
    state.itemsReady = true
    if (state.model === 'rig' && needsItemAtlas(current())) refresh()
  }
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
  const c = render(state.skin, state.model, current(), length, {
    phase: state.phase,
    quick,
    interactive: true,
    outputSize: isAnimation() ? state.gifSize : state.pngSize,
  })
  const target = output('.preview')
  if (target.width !== length) target.width = target.height = length
  paint(target, c)
  if (document.body.classList.contains('static-mode')) {
    document.body.classList.remove('static-mode')
    document.dispatchEvent(new Event('mccag:ready'))
  }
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
  if (state.model === 'rig' && state.skin && needsItemAtlas(current())) ensureItems()
  editor($('#controls'), state, t, updateControls, notify, keep)
  if (state.skin) refresh()
}
function useSkin(skin, identity = null) {
  const firstSample = !state.skin && skin === sample
  state.usingSample = skin === sample
  state.identity = identity
  state.skin = skin
  refreshCards()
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
  if (model === 'rig' && !(await assets.prepare(options))) return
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
    useSkin(same ? state.skin : sample, identity)
    notify(t('loaded'))
    return
  }
  useSkin(sample)
  return acquire(() => lookup(identity.method, identity.name, identity.host, true), identity, true)
}
function updateModel(model, message = '', phase = 0) {
  if (state.model === model && !message) return
  if (state.model !== model) site.track('m', model)
  state.model = model
  busy(true)
  state.phase = phase
  rebuild()
  if (state.skin) {
    const note = $('.notification-list .model-change')
    if (note) note.remove()
    notify(message || t('modelSwitched').replace('{model}', t('modelNames')[model]))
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
const cards = modelCards(t, icon)
const featured = spotlight({
  state, t, notify, start: startEditor, stage: () => output('.stage'), narrow,
  activate({model, options, format, phase, code}) {
    // Use the entire published look, never the author's identity or export resolution.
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
    site.track('l', model, code)
    updateModel(model, t('seasonApplied') || t('loaded'), phase)
  },
})
function refreshCards() {
  cards.refresh(state.skin, sample, narrow.matches, banner, state.model)
}

function setupButtons() {
  cards.bind(updateModel)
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
    gestures(el('preview'), state, site, refresh)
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
  $$('.stage, #mini').forEach((n) => {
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
      if (!skin) busy(false)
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
        (model, codes, kind) =>
          kind === 'share' ? site.track('s', model, codes[0]) : site.save(model, codes, kind),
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
    const snapshot = shareSnapshot(o)
    if (model === 'rig' && !(await assets.prepare(o))) return
    const showSaved = prepareShare(snapshot, true)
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
    if (!(await assets.prepare({ ...o, onlyHead: false }))) return
    const codes = presets.map((_, index) => makeCode({ ...snapshot, options: setView({ ...o }, index) }))
    const blob = await viewsZip(
      skin,
      o,
      n,
      (v) => notify(t('exporting') + ' ' + Math.round(v * codes.length) + ' / ' + codes.length, false, true),
      png,
    )
    saveFile(blob, 'MCCAG-3D-' + n + 'px.zip')
    state.engine.celebrate('save')
    state.engine
      .issueCodes(codes)
      .catch(() => codes)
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
  if (!state.skin || state.paused || document.hidden || !isMotion() || !motionVisible()) {
    clearInterval(motionTimer)
    motionTimer = null
    return
  }
  if (motionTimer) return
  let last = performance.now()
  motionTimer = setInterval(() => {
    if (document.hidden || state.paused || !isMotion() || !motionVisible()) return syncMotion()
    const time = performance.now(),
      o = current()
    state.phase = (state.phase + (Math.min(180, time - last) * o.speed) / duration(o.motion, o.pixelated)) % 1
    last = time
    refresh()
  }, 50)
}
async function init() {
  const { initial, select, resolve } = languageController({
    site,
    offline,
    apply: applyLanguage,
    clearTransient,
  })
  $('#language').onchange = (e) => select(e.target.value).catch(() => notify(t('failed'), true))
  const renderReady = enableEngine()
  refreshCards()
  await initial()
  setupButtons()
  setupInputs()
  if (linkedSource()) source(linkedSource())
  window.addEventListener('hashchange', () => {
    if (linkedModel()) updateModel(linkedModel())
    if (linkedSource()) source(linkedSource())
  })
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
  site.listen(({ data, version, country, now }) => {
    featured.update(data.siteinfo, now)
    if (!resolve(data.languages, country)) return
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

setupTheme()
