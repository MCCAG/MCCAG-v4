import { publicationPlayer } from './environment.js'
import { celebrate } from './celebrate.js'
import { makeCode, readCode } from './share.js'
import { renderPreview } from './art-preview.js'
import { issueCodes, resolveShare, shareInstructions, markBackground, verifyCopy } from './short.js'

export function sharePanel(t, apply, onSave = () => {}, onInvalid = () => {}, publish) {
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
  const submit = get('share-publish')
  submit.onclick = () => { if (activeShare?.code) publish(activeShare.code, false, activeShare.customBackground) }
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
    const message = key && t(key)
    status.textContent = [message, activeShare?.fallback && t('shareFallback')]
      .filter(Boolean)
      .join(' ')
    status.classList.toggle('issue', error && !!message)
  }
  function downloadMessage() {
    // Settings can sync after the page's static labels were translated.
    const box = get('download-hint')
    const start = t('downloadStart'), hint = t('downloadHint')
    box.querySelector('[i18n="downloadStart"]').textContent = start
    retry.textContent = t(start ? 'downloadRetry' : 'download-with-bg')
    box.querySelector('[i18n="downloadPeriod"]').textContent = start && t('downloadPeriod')
    box.querySelector('br').hidden = !hint
    box.querySelector('[i18n="downloadHint"]').textContent = hint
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
  get('share-copy').onclick = async () => {
    const token = ++serial
    const target = activeShare
    if (!target?.instructions) return
    get('share-copy').disabled = true
    try {
      if (target.official) await verifyCopy(target.code)
      if (!dialog.open || token !== serial) return
      copyResult(await copy(target.instructions), token)
    } catch (e) {
      if (token === serial) report(e.message, true)
    } finally {
      if (activeShare === target) get('share-copy').disabled = false
    }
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
        const remote = ['codeMissing', 'resolveError', 'skinBlocked', 'lookupFailed'].includes(e.message)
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
    canvas.dispatchEvent(new Event('preview-stop'))
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
  }
  function prepare(snapshot, saving = false) {
    const original = makeCode(snapshot)
    const current = { official: snapshot.identity?.method === 'mojang', customBackground: !!snapshot.options.image && snapshot.options.shape !== 'clear' }
    const ready = issueCodes([original]).then(([code]) => {
      markBackground(code, current.customBackground)
      const instructions = shareInstructions(t, code)
      Object.assign(current, { code, instructions, fallback: code === original })
      return current
    }).catch(e => ({ error: e.message || 'cmcheckFailed' }))
    // Initiate the clipboard write within the save gesture, even on slow animated exports.
    const automaticCopy = async () => {
      try {
        if (navigator.clipboard?.write && window.ClipboardItem) {
          const text = ready.then(v => {
            if (v.error) throw Error(v.error)
            return new Blob([v.instructions], { type: 'text/plain' })
          })
          text.catch(() => {})
          await navigator.clipboard.write([new window.ClipboardItem({ 'text/plain': text })])
          return true
        }
      } catch {}
      const data = await ready
      return !data.error && copy(data.instructions)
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
      if (!blob && snapshot.skin) {
        // Match what a recipient will get, including the portable background and PNG frame.
        const decoded = readCode(original)
        decoded.options.waitText = t('wait')
        renderPreview(snapshot.skin, decoded, { canvas })
      }
      const changes = get('post-changes')
      const notes = []
      if (snapshot.identity?.method !== 'mojang')
        notes.push(t('cmdefaultSkin').replace('{id}', publicationPlayer))
      if (current.customBackground) notes.push(t('cmdefaultBg'))
      changes.textContent = notes.filter(Boolean).join(' ')
      changes.hidden = !changes.textContent
      get('share-receive').hidden = !!blob
      get('share-code').textContent = t('shortBusy')
      submit.disabled = get('share-copy').disabled = true
      ready.then(({ code, error }) => {
        if (error) {
          if (activeShare === current && dialog.open) {
            get('share-code').textContent = '—'
            report(error, true)
          }
          return
        }
        onSave(snapshot.model, [code], blob ? 'image' : 'share')
        if (activeShare !== current || !dialog.open) return
        submit.disabled = get('share-copy').disabled = false
        get('share-code').textContent = code
        if (serial === token) report('')
        if (copied) copied.then((ok) => copyResult(ok, token))
      })
      if (blob) {
        downloadMessage()
        url = URL.createObjectURL(blob)
        preview.src = url
        retry.href = url
        retry.download = filename
        retry.onclick = () => {
          celebrate('save', dialog)
          ready.then(({ code }) => code && onSave(snapshot.model, [code], 'retry'))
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
