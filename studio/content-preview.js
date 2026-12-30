// This file is loaded only by the isolated, noindex console frame. Run the actual editor,
// including its responsive styles and renderers, without opening a visit or saving preferences.
import { serviceRoot } from './environment.js'
const consoleOrigin = new URL(serviceRoot).origin
const send = (type, payload = {}) => parent.postMessage({ type, ...payload }, consoleOrigin)
const $ = (selector) => document.querySelector(selector)
const next = () => new Promise(requestAnimationFrame)
let current, editor, loaded = false, localeStamp = '', lastScene = '', lastCode = ''

function localize(apply) {
  const { lang, words } = current
  const label = lang === 'jp' ? 'ja' : lang
  document.documentElement.lang = label
  if (![...$('#language').options].some(o => o.value === lang)) $('#language').add(new Option(label,lang))
  apply(words, lang)
  localeStamp = lang
}
function attach(info) {
  editor = info
  render(current).catch(failed)
}
function failed() {
  send('mccag:page-error',{ id: current?.id })
}
function scrollToItem(target, block = 'center') {
  target?.scrollIntoView({ block, behavior: 'instant', inline: 'nearest' })
}
// scrollIntoView can also move the console containing this preview iframe.
function positionPage(target, edge = 'center') {
  if (!target) return
  const { top, bottom } = target.getBoundingClientRect()
  const delta = edge === 'end' ? bottom - innerHeight : (top + bottom - innerHeight) / 2
  window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' })
}
// Draft updates must leave keyboard focus in the console field being edited.
function openPreview(dialog, show) {
  if (dialog.open) return show()
  const wasInert = dialog.inert
  dialog.inert = true
  try {
    show()
  } finally {
    dialog.inert = wasInert
  }
}
async function render(request) {
  const { lang, words, dark, key, target, data, selected, id, total, time, preset } = request
  document.documentElement.dataset.theme = dark ? 'night' : 'day'
  $('#theme-switch').setAttribute('aria-pressed', String(dark))
  if (localeStamp !== lang || key === 'Languages') localize(editor.applyLanguage)
  const dialog = $('#about-dialog')
  const info = ['about','updates','terms','privacy','team','contacts'].includes(target)
  if (!info && dialog.open) dialog.close()
  if (target !== 'announcement' && $('#alert-dialog').open) $('#alert-dialog').close()
  const site = editor.site.preview(data, words, total, time)
  if (target === 'recommendations') editor.featured.preview(preset)
  else editor.featured.update(data.siteinfo, time)
  const scene = [key,target,selected,request.jump].join('/')
  if (target === 'announcement') {
    openPreview($('#alert-dialog'), () => {
      editor.updateAnnouncement(site.data.announcement, 'admin-' + id)
      $('#announce').click()
    })
  } else if (info) {
    const tab = key === 'SiteInfo' ? 'about' : target
    if (!dialog.open) openPreview(dialog, () => $('#about-open').click())
    if (!$('#tab-' + tab).matches('[aria-selected=true]')) $('#tab-' + tab).click()
  }
  await next()
  if (current !== request) return
  if (info) {
    const sections = $('#about-panel').querySelectorAll('section:not(#contact-section):not(#team-section)')
    const section = target === 'contacts' ? $('#contact-section') :
      target === 'team' ? $('#team-section') : sections[selected]
    if (section) scrollToItem(section, 'start')
    else $('#about-panel').scrollTop=0
  } else if (target === 'recommendations') {
    window.scrollTo(0,0)
    // The same try-on logic as the real button uses a visitor's skin, never the author's.
    if (preset?.code && lastCode !== preset.code) {
      if ($('#spotlight').getAttribute('aria-busy') === 'true') {
        await new Promise(resolve=>setTimeout(resolve,90))
        if(current===request)return render(request)
        return
      }
      lastCode = preset.code
      $('#spotlight').click()
    }
  } else if (target === 'friends' || target === 'footer') {
    positionPage($('.footer-bar'), 'end')
  } else if (target === 'advertising') {
    positionPage($('#sponsor'))
  } else if (scene !== lastScene) {
    window.scrollTo(0,0)
  }
  lastScene = scene
  send('mccag:page-rendered',{ id })
}
function request(event) {
  if (event.source !== parent || event.origin !== consoleOrigin || event.data?.type !== 'mccag:page') return
  current = event.data
  if (loaded) {
    if (editor) render(current).catch(failed)
    return
  }
  loaded = true
  window.MCCAG_DRAFT = { localize, attach, failed }
  import('./app.js').catch(failed)
}
if (parent !== window) {
  document.addEventListener('click', e => {
    const a = e.target.closest('a')
    if (a) {
      e.preventDefault()
      if (a.href) send('mccag:destination',{ url:a.href })
      if (a.matches('.brand')) e.stopImmediatePropagation()
    }
    if (current?.key === 'Languages' && e.target.closest('[i18n],[i18n-placeholder]')) {
      const field = e.target.closest('[i18n],[i18n-placeholder]')
      send('mccag:word',{ key:field.getAttribute('i18n') || field.getAttribute('i18n-placeholder') })
    }
    if (e.target.closest('#gallery-open,[data-share],.downloads,#language-switch,#uploadButton,[type=file],#theme-switch')) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }, true)
  document.addEventListener('submit', e => {
    if (e.target.getAttribute('method') === 'dialog') return
    e.preventDefault()
    e.stopImmediatePropagation()
  }, true)
  window.addEventListener('message', request)
  send('mccag:page-ready')
} else {
  document.body.replaceChildren('请从站点管理打开预览。')
}
