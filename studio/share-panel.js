import { celebrate } from './celebrate.js'
import { makeCode } from './share.js'
import { issueCodes, resolveShare } from './short.js'

export function sharePanel(t, apply, onSave = () => {}, onInvalid = () => {}) {
  const get = (id) => document.getElementById(id)
  const dialog = get('share-dialog'),
    input = get('share-input'),
    status = get('share-status')
  const preview = get('saved-image'),
    load = get('share-load'),
    paste = get('share-paste')
  const retry = get('download-retry'),
    canvas = get('share-canvas')
  get('share-close').onclick = () => dialog.close()
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close()
  })
  let activeShare,
    url = '',
    timer,
    serial = 0
  function report(key, error = false) {
    status.textContent = [key && t(key), activeShare?.fallback && t('shareFallback')]
      .filter(Boolean)
      .join(' ')
    status.classList.toggle('issue', error)
  }
  function copyResult(result, token) {
    if (serial !== token || !dialog.open) return
    report(result ? 'copied' : 'copyDenied', !result)
    get('share-code').textContent = result ? activeShare.code : activeShare.instructions
    if (!result) {
      const selection = window.getSelection()
      selection.selectAllChildren(get('share-code'))
    }
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      const box = document.createElement('textarea')
      box.value = value
      box.style.cssText = 'position:fixed;left:-9999px;top:0'
      ;(dialog.open ? dialog : document.body).append(box)
      box.select()
      try {
        return document.execCommand('copy')
      } catch {
        return false
      } finally {
        box.remove()
      }
    }
  }
  get('share-copy').onclick = () => {
    const token = ++serial
    copy(activeShare.instructions).then((ok) => copyResult(ok, token))
  }
  function receive(raw, auto = false) {
    clearTimeout(timer)
    const token = ++serial
    async function accept() {
      if (!dialog.open || token !== serial || !raw.trim()) return
      try {
        const p = await resolveShare(raw)
        if (!dialog.open || token !== serial) return
        input.value = p.code
        dialog.close()
        apply(p)
      } catch (e) {
        if (!dialog.open || token !== serial) return
        const remote = ['codeMissing', 'resolveError'].includes(e.message)
        if (!auto || remote) {
          onInvalid()
          report(remote ? e.message : 'invalidParams', true)
        }
      }
    }
    if (auto) timer = setTimeout(accept, 350)
    else accept()
  }
  load.onclick = () => receive(input.value)
  paste.onclick = async () => {
    const token = ++serial
    clearTimeout(timer)
    try {
      const raw = await navigator.clipboard.readText()
      if (dialog.open && serial === token) receive(raw)
    } catch {
      if (dialog.open && serial === token) {
        report('pasteDenied', true)
        input.focus()
      }
    }
  }
  input.oninput = () => {
    serial++
    report('')
    receive(input.value, true)
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      receive(input.value)
    }
  }
  dialog.onclose = () => {
    serial++
    clearTimeout(timer)
    if (url) URL.revokeObjectURL(url)
    url = ''
    preview.removeAttribute('src')
    retry.removeAttribute('href')
    retry.onclick = null
    activeShare = null
    canvas.getContext('2d').clearRect(0, 0, 512, 512)
  }
  function prepare(snapshot, saving = false) {
    const original = makeCode(snapshot)
    const steps = t('shareSteps')
    const current = {}
    const ready = issueCodes([original]).then(([code]) => {
      // A cached or self-hosted translation may still use the pre-template wording.
      const instructions = steps.includes('{code}') ? steps.replace('{code}', code) : steps + '\n' + code
      Object.assign(current, { code, instructions, fallback: code === original })
      return current
    })
    // Initiate the clipboard write within the save gesture, even on slow animated exports.
    const automaticCopy = async () => {
      try {
        if (navigator.clipboard?.write && window.ClipboardItem) {
          const text = ready.then((v) => new Blob([v.instructions], { type: 'text/plain' }))
          await navigator.clipboard.write([new window.ClipboardItem({ 'text/plain': text })])
          return true
        }
      } catch {}
      return copy((await ready).instructions)
    }
    const copied = saving ? automaticCopy() : null
    return (blob = null, filename = '') => {
      const token = ++serial
      activeShare = current
      get('share-close').setAttribute('aria-label', t('closePanel'))
      get('share-model').textContent = t('modelNames')[snapshot.model]
      get('share-format').textContent =
        snapshot.format + '  ·  ' + snapshot.size + ' × ' + snapshot.size + ' px'
      input.value = ''
      report('')
      dialog.classList.toggle('saved', !!blob)
      get('share-title').textContent = t(blob ? 'savedTitle' : 'share')
      preview.hidden = get('after-export').hidden = !blob
      canvas.hidden = !!blob
      if (!blob && snapshot.preview) {
        const g = canvas.getContext('2d')
        g.clearRect(0, 0, 512, 512)
        g.imageSmoothingEnabled = !['chibi', 'sprite'].includes(snapshot.model)
        g.drawImage(snapshot.preview, 0, 0, 512, 512)
      }
      get('share-receive').hidden = !!blob
      get('share-code').textContent = t('shortBusy')
      get('share-copy').disabled = true
      ready.then(({ code }) => {
        onSave(snapshot.model, [code], blob ? 'image' : 'share')
        if (activeShare !== current || !dialog.open) return
        get('share-copy').disabled = false
        get('share-code').textContent = code
        if (serial === token) report('')
        if (copied) copied.then((ok) => copyResult(ok, token))
      })
      if (blob) {
        url = URL.createObjectURL(blob)
        preview.src = url
        retry.href = url
        retry.download = filename
        retry.onclick = () => {
          celebrate('save', dialog)
          ready.then(({ code }) => onSave(snapshot.model, [code], 'retry'))
        }
        preview.alt = t('modelNames')[snapshot.model]
      }
      dialog.showModal()
      dialog.querySelector('.share-content').scrollTop = 0
      celebrate(blob ? 'save' : 'share', dialog)
    }
  }
  return prepare
}
