import { buttonText, dayMs, recommendation, siteOffset, tint, todayAt } from './season.js'

// The invitation is passive until clicked. Its code is a portable, identity-free
// preset, so neither a skin lookup nor a short-code lookup is needed on page load.
export function spotlight({ state, t, start, activate, clicked, stage, narrow, notify }) {
  const button = document.getElementById('spotlight')
  const label = button.querySelector('span')
  let site, timer, active, pending, offset = 0
  function sync() {
    button.hidden = !active
    button.parentElement.classList.toggle('featured', !!active)
    if (!active) return
    const lang = document.documentElement.lang
    const name = buttonText(active, lang === 'ja' ? 'jp' : lang)
    if (label.textContent !== name) label.textContent = name
    button.title = name
    tint(button, active.color)
  }
  function check() {
    clearTimeout(timer)
    const stamp = Date.now() + offset
    active = recommendation(site, todayAt(stamp))
    sync()
    if (site?.recommendations?.length && !document.hidden)
      timer = setTimeout(check, dayMs - ((stamp + siteOffset) % dayMs) + 50)
  }
  function update(data, serverTime) {
    if (Number.isFinite(serverTime)) offset = serverTime - Date.now()
    site = data
    check()
  }
  document.addEventListener('visibilitychange', check)
  button.onclick = async () => {
    const target = active
    if (!target || pending) return
    clicked?.(target.holiday === 'custom' ? 'custom_' + target.date.replaceAll('-', '') : target.holiday)
    pending = true
    button.setAttribute('aria-busy','true')
    try {
      const previous = state.model
      if (!(await start())) return
      const preset = state.engine.readCode(target.code)
      const options = state.all[preset.model]
      if (preset.model === 'rig' && !(await state.prepareRig(preset.options))) return
      if (previous !== state.model || options !== state.all[preset.model] || target !== active) return
      // Render locally from the portable payload. The token travels with the same site sync.
      activate(preset, /^[2-9A-HJ-NP-Z]{8}$/.test(target.token || '') ? target.token : preset.code)
      if (narrow.matches) stage().scrollIntoView({
        block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      })
    } catch {
      notify(t('invalidParams'),true)
    } finally {
      pending = false
      button.removeAttribute('aria-busy')
    }
  }
  return {
    update, sync,
    preview(item) {
      active = item
      sync()
    },
  }
}
