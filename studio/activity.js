import { equipment, expressions } from './rig-options.js'
import { models, moves, patterns, sizes, spritePoses, stills } from './quick.js'

// Keep the wire format small. Values come from fixed controls, never from form text.
const sources = { mojang: 'm', website: 'w', upload: 'u', sample: 'e' }
export const sourceTag = (method) => sources[method] || ''
const fields = { player: 'M', webPlayer: 'Q', host: 'O' }
const clicks = {
  'share-copy': 'c', 'share-paste': 'p', reset: 'r', announce: 'A',
  'about-open': 'I', donate: 'd',
}
const tabs = { mojang: 'j', website: 'w', upload: 'u', style: 't', bg: 'h' }
const info = { updates: 'W', terms: 'R', privacy: 'Y', about: 'N' }

// Navigation and the activity log accept exactly the same deep links.
export function editorLink(hash) {
  const [, kind, name] = /^#(model|source)=(\w+)$/.exec(hash) || []
  if (kind === 'model' && models.includes(name)) return { model: name }
  if (kind === 'source' && ['mojang', 'website', 'upload'].includes(name)) return { source: name }
  return {}
}

function controlKey(button) {
  if (button.classList.contains('caption-text')) return 'caption'
  const k = button.dataset.key || ''
  if (button.type === 'color' && !k) return 'color'
  if (k === 'imageAngle') return 'angle'
  if (/^(?:head|body|la|ra|ll|rl)Scale$/.test(k)) return 'partScale'
  if (/^[lr]aItem[XYZ]$/.test(k)) return 'itemAngle'
  if (/^[lr]aItemScale$/.test(k)) return 'itemScale'
  if (/^[lr]aVisible$/.test(k)) return 'itemVisible'
  if (/^[lr]aGrip$/.test(k)) return 'itemGrip'
  if (k.startsWith('turn')) return 'turn'
  return /^[A-Za-z][A-Za-z0-9]{0,29}$/.test(k) ? k : ''
}

// A missing referrer can also mean that the referring page or browser withheld it.
// Never copy the full URL, path, arbitrary fragment, query string, or a literal IP.
export function entryPoint(location, referrer, navigation) {
  const page = /^\/(zh|en|ja|ko|fr|de)(?:\/|$)/.exec(location.pathname)?.[1] || 'auto'
  const link = editorLink(location.hash)
  let via = 'unknown'
  if (navigation === 'reload') via = 'reload'
  else if (navigation === 'back_forward') via = 'history'
  else if (referrer) {
    try {
      const from = new URL(referrer)
      if (from.origin === location.origin)
        via = /\/guide(?:\/|$)/.test(from.pathname) ? 'guide' : 'internal'
      else if (/^https?:$/.test(from.protocol)) {
        const host = from.hostname.replace(/\.$/, '')
        via = host.length <= 253 && /^(?:[a-z0-9-]{1,63}\.)+[a-z][a-z0-9-]{0,62}$/.test(host)
          ? host : 'external'
      }
    } catch {}
  }
  return { via, page, target: link.model || link.source || '' }
}

function choice(button, state) {
  const { choice, expression, slot, gear, bank, faces } = button.dataset
  const activity = button.closest('[data-activity]')?.dataset.activity
  if (activity) return activity
  if (bank != null) return 'bank' + bank
  if (faces != null) return 'faces' + faces
  if (slot) return 'slot_' + slot
  if (expression) return 'face' + expressions.indexOf(expression)
  if (gear) return button.dataset.gearSlot + equipment.indexOf(gear)
  if (choice != null) {
    if (state.model === 'rig') return 'view' + choice
    if (state.model === 'sprite') return 'sprite' + spritePoses.indexOf(choice)
    if (state.model === 'chibi')
      return state.all.chibi.animate ? 'move' + moves.indexOf(choice) : 'still' + stills.indexOf(choice)
  }
  if (button.dataset.pattern) return 'pattern' + patterns.indexOf(button.dataset.pattern)
  return ''
}

export function bindActivity(site, state) {
  // A single edit can produce many keyboard, paste and IME events. Record one per field edit.
  const edited = new WeakSet()
  function input({ target }) {
    const op = fields[target.id]
    if (typeof op !== 'string') return
    if (!target.value.trim()) return edited.delete(target)
    if (edited.has(target)) return
    edited.add(target)
    site.track(op)
  }
  document.addEventListener('input', input, true)
  document.addEventListener('focusout', ({ target }) => edited.delete(target), true)
  function click(event) {
    const b = event.target.closest?.('button,a')
    if (!b) return
    const d = b.dataset
    const track = (op, value = '') => site.track(op, state.model, value)
    if (d.friend) return track('J', d.friend)
    if (b.matches('.contact-jump,#contact-section a,#studio-contact,.studio-invite')) return track('C', d.contact)
    if (b.id === 'credit') return track('I', state.model)
    if (b.matches('.inspiration')) return track('I', b.closest('.model-card')?.querySelector('.model')?.dataset.model)
    if (b.matches('#makers a')) return track('I', 'maker')
    if (b.id === 'theme-switch') return track('T', document.documentElement.dataset.theme === 'night' ? 'day' : 'night')
    if (d.info) return track(info[d.info] || 'I')
    if (b.id === 'sponsor') {
      const media = b.querySelector('source')?.media
      return track(media && matchMedia(media).matches ? 'a' : 'b', d.campaign || '')
    }
    const op = clicks[b.id] || tabs[d.source || d.edit || d.tab]
    if (typeof op === 'string') return track(op)
    if (b.matches('.expand')) return track('z')
    if (b.matches('.restore')) return track('q')
    if (b.matches('.save')) return track('G')
    if (b.matches('.play')) return track('n', state.paused ? 'play' : 'pause')
    if (b.matches('[i18n="donate"]')) return track('d')
    if (b.closest('#controls')) {
      // The underlying select reports a single change once the user picks a joint.
      if (b.matches('.picker-trigger')) return
      const arg = choice(b, state)
      return track(d.choice != null ? 'P' : state.tab === 'bg' ? 'v' : 'k', arg)
    }
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', (e) => {
    if (e.button === 1 && e.target.closest?.('a')) click(e)
  }, true)
  document.addEventListener('change', (event) => {
    const b = event.target
    // Numeric drafts are private. Only the linked slider emits a committed edit.
    if (b.classList.contains('range-number')) return
    if (typeof fields[b.id] === 'string') return input(event)
    if (b.matches('.format') && ['PNG', 'GIF', 'APNG'].includes(b.value))
      site.track('F', state.model, b.value)
    else if (b.matches('.resolution') && sizes.includes(Number(b.value)))
      site.track('D', state.model, b.value)
    else if (b.id === 'language') site.track('L', '', /^(zh|en|jp|ko|fr|de)$/.test(b.value) ? b.value : '')
    else if (b.closest('#controls')) {
      const op = b.type === 'file' ? 'U' : state.tab === 'bg' ? 'v' : 'k'
      site.track(op, state.model, op === 'U' ? '' : controlKey(b))
    }
  }, true)
}
