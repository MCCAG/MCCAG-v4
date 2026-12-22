import { makeCode, readCode } from './share.js'

export function sharePanel(t, apply, onSave = () => {}) {
  const get = (id) => document.getElementById(id)
  const dialog = get('share-dialog'),
    input = get('share-input'),
    status = get('share-status')
  const preview = get('saved-image'),
    load = get('share-load'),
    paste = get('share-paste')
  const retry = get('download-retry'),
    native = get('share-native'),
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
  // Open the system share sheet only after an explicit press. Never attach source files.
  function sharingOptions(blob, filename, instructions) {
    const payload = { title: 'MCCAG', text: instructions }
    if (blob && typeof File !== 'undefined' && navigator.canShare) {
      const files = [new File([blob], filename, { type: blob.type })]
      try {
        if (navigator.canShare({ ...payload, files })) payload.files = files
      } catch {}
    }
    return payload
  }
  native.onclick = async () => {
    const payload = activeShare.payload,
      token = ++serial
    try {
      await navigator.share(payload)
    } catch (e) {
      if (token === serial && dialog.open && e.name !== 'AbortError') report('nativeError', true)
    }
  }
  let activeShare,
    url = '',
    timer,
    serial = 0
  function report(key, error = false) {
    status.textContent = key ? t(key) : ''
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
    try {
      const p = readCode(raw)
      input.value = p.code
      const accept = () => {
        if (!dialog.open) return
        dialog.close()
        apply(p)
      }
      if (auto) timer = setTimeout(accept, 350)
      else accept()
    } catch {
      if (!auto) report('invalidParams', true)
    }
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
    const code = makeCode(snapshot)
    const instructions = t('shareSteps') + '\n' + code
    // Start the write during the save click. Animated exports may outlive user activation.
    const copied = saving ? copy(instructions) : null
    return (blob = null, filename = '') => {
      const token = ++serial
      const payload = sharingOptions(blob, filename, instructions)
      activeShare = { code, instructions, payload }
      native.hidden = typeof navigator.share !== 'function'
      native.querySelector('span').textContent = t(payload.files ? 'shareImage' : 'shareNow')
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
      get('share-code').textContent = code
      if (blob) {
        url = URL.createObjectURL(blob)
        preview.src = url
        retry.href = url
        retry.download = filename
        retry.onclick = () => onSave(snapshot.model, [code], 'retry')
        onSave(snapshot.model, [code], 'image')
        preview.alt = t('modelNames')[snapshot.model]
      }
      dialog.showModal()
      dialog.querySelector('.share-content').scrollTop = 0
      if (copied) copied.then((ok) => copyResult(ok, token))
    }
  }
  return prepare
}
