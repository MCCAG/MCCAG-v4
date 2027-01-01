import { element } from './dom.js'

const shapes = {
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',
  spark: 'M12 2v6h4v4h6v1h-6v4h-4v5h-1v-5H7v-4H2v-1h5V8h4V2Z',
  gem: 'M3 9 7 4h10l4 5-9 11L3 9Zm0 0h18M10 4 8 9l4 11 4-11-2-5',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  flag: 'M5 22V4q3-3 7-1t8 0v11q-4 2-8 0t-7 0',
  exit: 'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  gear: 'M12 3v2m0 14v2M3 12h2m14 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  down: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M18 6 6 18',
  share: 'M13.5 3.5 22 11l-8.5 7.5V14C8 14 4.6 16.4 2 20.5 2.6 12.9 6.1 8.3 13.5 8Z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  copy: 'M7 7h13v13H7zM4 15V4h11',
  heart: 'M12 21 3.9 13C-2 7.1 5.7.2 11 5.2L12 6.3l1-1.1C18.3.2 26 7.1 20.1 13Z',
  plus: 'M12 4v16M4 12h16',
  shuffle: 'M3 6h2c5 0 9 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.6-1.6 5.1-3.6M14 9.6C15.5 7.6 17 6 19 6h2m-3-3 3 3-3 3',
  refresh: 'M20 9a8.5 8.5 0 0 0-15-2L3 10m0-6v6h6m-5 5a8.5 8.5 0 0 0 15 2l2-3m0 6v-6h-6',
  check: 'm4 12 5 5L20 6',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  star: 'm12 3 2.7 5.8L21 10l-4.6 4.3L17.5 21 12 18l-5.5 3 1.1-6.7L3 10l6.3-1.2Z',
  pulse:'M3 18V9h4v9zm7 0V4h4v14zm7 0v-6h4v6z',
  calendar:'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  trophy: 'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',
  send: 'M21 3 3 10l7 3 3 8 8-18ZM10 13 21 3',
}
export function glyph(name) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', shapes[name])
  svg.append(path)
  return svg
}
export function control(cls, label, icon, action, compact = false) {
  const b = element('button', cls)
  b.type = 'button'
  if (icon) b.append(glyph(icon))
  if (compact) {
    b.setAttribute('aria-label', label)
    b.title = label
  } else b.append(element('span', '', label))
  b.onclick = action
  return b
}
export function panel(name, title, t, action) {
  const box = element('dialog', 'alert-dialog gallery-dialog')
  box.id = 'gallery-' + name
  box.setAttribute('aria-labelledby', box.id + '-title')
  const head = element('header', 'gal-heading')
  const h = element('h2', '', title)
  h.id = box.id + '-title'
  h.tabIndex = -1
  h.autofocus = true
  if (name === 'dialog' || name === 'post') h.prepend(document.querySelector('#gallery-open svg').cloneNode(true))
  head.append(h)
  if (action) head.append(action)
  head.append(control('gal-close', t('closePanel'), 'close', () => box.close(), true))
  const status = element('div', 'gal-notice')
  status.setAttribute('role', 'status')
  box.append(head, status)
  let timer
  const hide = () => status.replaceChildren()
  box.message = (text, error = false) => {
    clearTimeout(timer)
    if (!text) return hide()
    status.classList.toggle('issue', error)
    status.textContent = text
    timer = setTimeout(hide, error ? 4000 : 2000)
  }
  box.onclick = (event) => {
    if (event.target !== box) return
    const r = box.getBoundingClientRect()
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      box.close()
  }
  const sync = () => document.dispatchEvent(new Event('gallery-visibility'))
  box.addEventListener(
    'close',
    () => {
      clearTimeout(timer)
      box.remove()
      sync()
    },
    { once: true },
  )
  box.present = () => {
    document.body.append(box)
    box.showModal()
    sync()
  }
  return box
}
export async function copyText(button, code, box, t, steps = false) {
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    const field = element('textarea')
    field.value = code
    field.style.cssText = 'position:fixed;left:-1000px'
    box.append(field)
    field.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    field.remove()
    button.focus({ preventScroll: true })
    if (!ok) {
      if (steps) {
        let manual = box.querySelector('.cm-manual-copy')
        if (!manual) {
          manual = element('textarea', 'cm-manual-copy')
          manual.readOnly = true
          manual.setAttribute('aria-label', t('share'))
          box.querySelector('.cm-work-details').append(manual)
        }
        manual.value = code
        manual.focus()
        manual.select()
      }
      const target = button.closest('.gal-code')?.querySelector('code')
      if (target) window.getSelection()?.selectAllChildren(target)
      return box.message(t('copyDenied'), true)
    }
  }
  if (steps) box.querySelector('.cm-manual-copy')?.remove()
  const original = steps ? 'share' : 'copy'
  button.querySelector('svg')?.replaceWith(glyph('check'))
  box.message(t(steps ? 'copied' : 'galleryCopied'))
  clearTimeout(button.restoreIcon)
  button.restoreIcon = setTimeout(() => button.querySelector('svg')?.replaceWith(glyph(original)), 1700)
}
