import { element, button } from './dom.js'

async function poseOptions(raw, engine) {
  if (raw.startsWith('{')) {
    const { readPose } = await import('./rig-params.js')
    return readPose(raw)
  }
  const { resolveShare } = engine || (await import('./engine.js'))
  const { model, options } = await resolveShare(raw)
  if (model !== 'rig') throw Error('invalidParams')
  return options
}

export function poseControls(parent, state, t, redraw, notify) {
  const input = element('textarea', 'code-input'),
    row = element('div', 'param-buttons')
  input.placeholder = t('poseHint')
  input.setAttribute('aria-label', t('params'))
  input.rows = 6
  input.spellcheck = false
  input.maxLength = 12000
  input.value = state.poseDraft || ''
  input.oninput = () => (state.poseDraft = input.value)
  const load = button(t('importParams'), async () => {
    const raw = input.value.trim()
    const current = () => input.isConnected && input.value.trim() === raw
    load.disabled = true
    try {
      const options = await poseOptions(raw, state.engine)
      if (!current() || !(await state.prepareRig(options)) || !current()) return
      state.all.rig = { ...options, waitText: t('wait') }
      state.part = 'model'
      state.itemPage = null
      redraw()
      notify(t('loaded'))
    } catch (error) {
      if (current()) {
        const remote = ['codeMissing', 'resolveError', 'skinBlocked', 'lookupFailed'].includes(error.message)
        const key = remote ? error.message : 'invalidParams'
        notify(t(key), true)
      }
    } finally {
      load.disabled = false
    }
  })
  const save = button(t('exportParams'), async () => {
    try {
      const { writePose } = await import('./rig-params.js')
      if (!input.isConnected) return
      state.poseDraft = input.value = writePose(state.all.rig)
      input.focus()
      input.select()
    } catch {
      notify(t('failed'), true)
    }
  })
  load.dataset.activity = 'poseImport'
  save.dataset.activity = 'poseExport'
  load.className = 'button button-primary'
  save.className = 'button button-secondary'
  row.append(load, save)
  parent.append(input, row)
}
