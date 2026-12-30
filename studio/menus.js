/* One popup for the site. Keep it outside the clipped, moving card pages. */
const list = document.createElement('ul')
list.id = 'mccag-options'
list.className = 'language-selector-list'
list.setAttribute('role', 'listbox')
list.inert = true
list.setAttribute('aria-hidden', 'true')
document.body.append(list)

let active = null
let index = 0
let buffer = ''
let resetType
function highlight(i, reveal = true) {
  index = Math.max(0, Math.min(list.children.length - 1, i))
  for (const row of list.children) row.classList.toggle('cursor', row === list.children[index])
  const option = list.children[index]
  if (!option) return
  active.trigger.setAttribute('aria-activedescendant', option.id)
  if (!reveal) return
  const view = list.clientHeight || parseFloat(list.style.getPropertyValue('--limit'))
  if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop
  if (option.offsetTop + option.offsetHeight > list.scrollTop + view)
    list.scrollTop = option.offsetTop + option.offsetHeight - view
}
export function closeMenu() {
  if (!active) return
  active.trigger.setAttribute('aria-expanded', 'false')
  active.trigger.removeAttribute('aria-activedescendant')
  list.classList.remove('open')
  list.inert = true
  list.setAttribute('aria-hidden', 'true')
  if (active.dialog) document.body.append(list)
  active = null
  buffer = ''
}
function choose(i) {
  if (!active) return
  const { select, trigger } = active
  const value = select.options[i]?.value
  closeMenu()
  if (value == null || select.value === value) return
  select.value = value
  syncMenu(select)
  select.dispatchEvent(new Event('input', { bubbles: true }))
  select.dispatchEvent(new Event('change', { bubbles: true }))
  if (trigger.isConnected) trigger.focus({ preventScroll: true })
}
function show(select, trigger) {
  closeMenu()
  const isLanguage = select.id === 'language'
  if (!select.options.length || select.disabled) return
  // A modal makes the rest of the page inert. Anchor the shared list inside that dialog.
  const dialog = trigger.closest('dialog[open]')
  if (dialog) dialog.append(list)
  active = { select, trigger, dialog }
  trigger.setAttribute('aria-expanded', 'true')
  list.inert = false
  list.removeAttribute('aria-hidden')
  list.classList.toggle('top-language', isLanguage)
  list.setAttribute('aria-label', trigger.getAttribute('aria-label'))
  list.replaceChildren(
    ...Array.from(select.options, (option, i) => {
      const li = document.createElement('li')
      li.id = 'mccag-option-' + i
      li.setAttribute('role', 'option')
      li.setAttribute('aria-selected', option.selected)
      li.className = 'language-selector-item'
      li.textContent = option.text
      li.onclick = () => choose(i)
      li.onpointermove = () => {
        if (active && index !== i) highlight(i, false)
      }
      return li
    }),
  )
  const anchor = trigger.getBoundingClientRect()
  const origin = dialog?.getBoundingClientRect()
  const rect = origin
    ? { top: anchor.top - origin.top, bottom: anchor.bottom - origin.top,
        left: anchor.left - origin.left, right: anchor.right - origin.left, width: anchor.width }
    : anchor
  const { clientWidth: w, clientHeight: h } = dialog || document.documentElement
  const below = isLanguage ? Math.round(rect.bottom + 5) : rect.bottom + 6
  const above = !isLanguage && h - below < Math.min(list.scrollHeight, 300) + 12 && rect.top > h - below
  const space = above ? rect.top - 15 : h - below - 10
  list.style.setProperty('--limit', Math.max(40, Math.min(300, space)) + 'px')
  list.style.setProperty('--menu-offset', above ? '4px' : '-4px')
  list.style.top = above ? 'auto' : below + 'px'
  list.style.bottom = above ? h - rect.top + 6 + 'px' : 'auto'
  list.style.minWidth = isLanguage ? '0px' : Math.min(w - 24, rect.width) + 'px'
  list.style.right = 'auto'
  list.style.left = '0px'
  const left = isLanguage
    ? w - list.offsetWidth - (w > 980 ? 30 : 14)
    : rect.left > w / 2
      ? rect.right - list.offsetWidth
      : rect.left
  list.style.left = Math.max(10, Math.min(w - list.offsetWidth - 10, left)) + 'px'
  list.scrollTop = 0
  list.classList.add('open')
  highlight(select.selectedIndex)
}
function key(e, select, trigger) {
  if (e.key === 'Tab') {
    closeMenu()
    return
  }
  if (e.key === 'Escape') {
    if (active) {
      e.preventDefault()
      closeMenu()
    }
    return
  }
  const control = ['ArrowDown', 'ArrowUp', 'Home', 'End', ' ', 'Enter'].includes(e.key)
  if (!control && (e.key.length !== 1 || e.altKey || e.metaKey || e.ctrlKey)) return
  e.preventDefault()
  if (e.key === 'Enter' || e.key === ' ') {
    if (active?.trigger === trigger) choose(index)
    else {
      show(select, trigger)
      highlight(index)
    }
    return
  }
  const opened = active?.trigger === trigger
  if (!opened) show(select, trigger)
  if (e.key === 'Home') highlight(0)
  else if (e.key === 'End') highlight(select.options.length - 1)
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const diff = e.key === 'ArrowDown' ? 1 : -1
    highlight(opened ? (index + diff + select.options.length) % select.options.length : index)
  } else {
    clearTimeout(resetType)
    buffer += e.key.toLowerCase()
    resetType = setTimeout(() => {
      buffer = ''
    }, 650)
    const found = Array.from(select.options).findIndex((o) => o.text.toLowerCase().startsWith(buffer))
    if (found !== -1) highlight(found)
  }
}
export function syncMenu(select) {
  if (!select) return
  const language = select.id === 'language'
  const button = language ? document.querySelector('#language-switch') : select.previousElementSibling
  if (!button) return
  if (!language) {
    button.disabled = select.disabled || !select.options.length
    button.textContent = select.selectedOptions[0]?.text || ''
    button.parentElement.hidden = select.hidden
  }
  button.setAttribute('aria-label', select.getAttribute('aria-label') || button.textContent)
}
export function menu(select) {
  let trigger
  if (select.id === 'language') trigger = document.querySelector('#language-switch')
  else {
    const wrap = document.createElement('span')
    wrap.className = 'picker'
    trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'picker-trigger'
    select.before(wrap)
    wrap.append(trigger, select)
  }
  trigger.setAttribute('role', 'combobox')
  trigger.setAttribute('aria-haspopup', 'listbox')
  trigger.setAttribute('aria-controls', list.id)
  trigger.setAttribute('aria-expanded', 'false')
  trigger.onclick = () => (active?.trigger === trigger ? closeMenu() : show(select, trigger))
  trigger.onkeydown = (e) => key(e, select, trigger)
  syncMenu(select)
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (active && !active.trigger.contains(e.target) && !list.contains(e.target)) closeMenu()
  },
  true,
)
document.addEventListener('focusin', (e) => {
  if (active && !active.trigger.contains(e.target) && !list.contains(e.target)) closeMenu()
})
list.onmousedown = (e) => e.preventDefault()
document.addEventListener(
  'scroll',
  (e) => {
    if (active && e.target !== list && (e.target === document || e.target.contains?.(active.trigger)))
      closeMenu()
  },
  true,
)
window.addEventListener('resize', closeMenu)
window.addEventListener('blur', closeMenu)
