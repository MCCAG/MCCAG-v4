import { element } from './dom.js'

// A typed value must represent an actual slider stop. Browsers silently round
// and clamp range.value, so validate the draft before changing any model state.
export function parseRangeValue(raw, range) {
  const value = raw.trim().normalize('NFKC').replace('−', '-').replace(',', '.')
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return null
  const n = Number(value), min = Number(range.min), max = Number(range.max)
  const step = Number(range.step) || 1
  if (!Number.isFinite(n) || n < min || n > max || !Number.isInteger((n - min) / step)) return null
  return n
}

function showLimits(field, range, t) {
  const unit = range.dataset.unit
  const text = t('rangeLimits').replace('{min}', range.min + unit).replace('{max}', range.max + unit)
  const extra = Number(range.step) === 1 ? '' : ' · ' + t('rangeStep').replace('{step}', range.step)
  const hint = element('span', 'range-hint', text + extra)
  hint.id = 'range-limits'
  field.setAttribute('aria-describedby', hint.id)
  document.body.append(hint)
  // The two editor panels are transformed and clipped. Keep the hint in the
  // viewport, even when scrolling a long settings panel or opening a keyboard.
  const box = field.parentElement
  const panel = box.closest('.settings-body')
  const events = new AbortController()
  function close() {
    events.abort()
    hint.remove()
    field.removeAttribute('aria-describedby')
  }
  function place() {
    if (!field.isConnected) return close()
    const r = box.getBoundingClientRect()
    const bounds = panel.getBoundingClientRect()
    const top = Math.max(6, window.visualViewport?.offsetTop || 0)
    hint.hidden = !r.width || r.bottom < Math.max(top, bounds.top) || r.top > bounds.bottom
    if (hint.hidden) return
    const left = Math.min(document.documentElement.clientWidth - 8, r.right) - hint.offsetWidth
    hint.style.left = Math.max(8, left) + 'px'
    const y = r.top - hint.offsetHeight - 7
    hint.style.top = (y >= top ? y : r.bottom + 7) + 'px'
  }
  const options = { signal: events.signal, passive: true, capture: true }
  window.addEventListener('scroll', place, options)
  window.addEventListener('resize', place, options)
  window.visualViewport?.addEventListener('resize', place, options)
  window.visualViewport?.addEventListener('scroll', place, options)
  place()
  return close
}

export function rangeValue(range, t, notify) {
  const wrap = element('label', 'range-value')
  const field = element('input', 'range-number')
  field.type = 'text'
  field.autocomplete = 'off'
  field.spellcheck = false
  field.inputMode = Number(range.min) < 0 ? 'text' : Number(range.step) < 1 ? 'decimal' : 'numeric'
  field.enterKeyHint = 'done'
  field.setAttribute('aria-label', range.getAttribute('aria-label') + ' ' + range.dataset.unit.trim())
  wrap.append(field, element('span', 'range-unit', range.dataset.unit.trim()))
  let closeHint
  function commit() {
    const value = parseRangeValue(field.value, range)
    if (value === null) {
      if (!field.hasAttribute('aria-invalid')) notify(t('rangeError'), true)
      field.setAttribute('aria-invalid', 'true')
      if (document.activeElement === field) field.select()
      return false
    }
    field.value = String(value)
    if (value === range.valueAsNumber) return true
    // Reuse slider handlers for the live preview, linked fields, reset state and analytics.
    range.value = field.value
    range.dispatchEvent(new Event('input', { bubbles: true }))
    range.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }
  field.onfocus = () => {
    closeHint = showLimits(field, range, t)
    field.select()
  }
  field.oninput = () => field.removeAttribute('aria-invalid')
  field.onkeydown = (e) => {
    if (e.isComposing || !['Enter', 'Escape'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') field.value = range.value
    else if (!commit()) return
    field.blur()
  }
  field.onblur = () => {
    closeHint?.()
    closeHint = null
    if (range.isConnected && field.value !== range.value && !commit()) field.value = range.value
    field.removeAttribute('aria-invalid')
  }
  return wrap
}
