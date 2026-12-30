export const $ = (selector) => document.querySelector(selector)
export const $$ = (selector) => Array.from(document.querySelectorAll(selector))

export function storage(key, val) {
  if (globalThis.MCCAG_DRAFT) return
  try {
    if (val === undefined) return localStorage.getItem(key)
    if (val === null) localStorage.removeItem(key)
    else localStorage.setItem(key, val)
  } catch {}
}

export function element(tag, className = '', str = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = str
  return node
}

export function button(name, click, active = null) {
  const b = element('button', '', name)
  b.type = 'button'
  b.onclick = click
  if (active !== null) b.setAttribute('aria-pressed', active)
  return b
}

export function syncRange(input, val) {
  input.value = val
  input.style.setProperty('--pc', ((input.value - input.min) / (input.max - input.min)) * 100 + '%')
  input.parentNode.querySelector('.range-number').value = input.value
}
