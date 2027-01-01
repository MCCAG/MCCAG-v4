import { publicationPlayer } from './environment.js'
import { element as el } from './dom.js'
import { control, panel } from './gallery-ui.js'
import { artwork } from './gallery-art.js'
import { community, errorText, previewLab } from './community-api.js'
import { retryable } from './requests.js'
import { tokenWithBackground } from './short.js'
import { rules, labLink } from './community-account.js'

export function submitCode(ctx, host, code, back, done, login) {
  const { c, t, state } = ctx
  const form = el('form', 'cm-post cm-form')
  form.method = 'post'
  const art = artwork(ctx)
  const field = el('textarea')
  field.id = 'gallery-input'
  field.placeholder = t('galleryPlaceholder')
  field.rows = 2
  field.autocomplete = 'off'
  field.spellcheck = false
  field.maxLength = 2048
  field.setAttribute('aria-label', t('codeLabel'))
  const feedback = el('p', 'cm-form-hint')
  feedback.setAttribute('role', 'status')
  const hint = el('p', 'cm-post-hint')
  const submit = control('gal-primary', '', 'send', null)
  let reviewFirst = ctx.reviewFirst !== false
  function showMode(confirmChanges = false) {
    hint.textContent = reviewFirst === null ? '' : c(reviewFirst ? 'official' : 'directPost')
    const action = reviewFirst === null ? 'galleryRetry' : reviewFirst ? 'gallerySubmit' : 'galleryPublish'
    submit.querySelector('span').textContent = confirmChanges ? c('confirmPost') : t(action)
  }
  showMode()
  submit.type = 'submit'
  submit.disabled = true
  const retry = control('gal-primary', t('galleryRetry'), 'refresh', () => {
    ctx.activity('retry')
    change()
  })
  const changes = el('p', 'cm-post-changes')
  changes.setAttribute('role', 'status')
  const preview = el('div', 'gal-confirm')
  const line = el('div', 'cm-line')
  line.append(
    el('b', '', t('codeLabel')),
    control('', c('rules'), 'shield', () => {
      ctx.activity('rules')
      rules(ctx)
    }),
  )
  form.append(
    el('h3', '', t('galleryPublish')),
    hint,
    line,
    field,
    changes,
    preview,
    el('p', 'gal-warning', t('galleryNotice')),
    feedback,
    submit,
  )
  if (previewLab) form.append(labLink(c('lab'), '/preview/'))
  const prev = control('cm-back', c('back'), 'left', back)
  host.replaceChildren(prev, form)
  let timer,
    version = 0,
    candidate,
    ctl
  host.closest('dialog').addEventListener('close', () => {
    clearTimeout(timer)
    ctl?.abort()
  }, { once: true })
  function active(id) {
    return id === version && form.isConnected && !!form.closest('dialog[open]')
  }
  function failed(err, phase) {
    if (err.status === 401) return login(field.value.trim())
    candidate = null
    submit.disabled = true
    feedback.classList.add('cm-bad')
    feedback.textContent = err.status ? errorText(c, err) : t(err.message) ?? errorText(c, err)
    preview.replaceChildren()
    if (err.message === 'postChanged') {
      // A different account or review policy requires a fresh, explicit confirmation.
      changes.textContent = ''
      reviewFirst = null
      showMode()
      submit.replaceWith(retry)
      return
    }
    // A retry only rebuilds the preview, even if the response to a submit was lost.
    // An HTTP status takes priority over generic error names such as "failed".
    const temporary = err.status ? retryable(err) :
      err.name === 'AbortError' || err instanceof TypeError || err instanceof SyntaxError ||
      ['upstream', 'resolveError', 'cmcheckFailed', 'resource', 'network', 'failed'].includes(err.message)
    if (temporary) ctx.fault(phase, err)
    if (temporary || err.message === 'skinChanged' || err.message === 'cmskinChanged') submit.replaceWith(retry)
  }
  function change() {
    const id = ++version
    clearTimeout(timer)
    ctl?.abort()
    candidate = null
    submit.disabled = true
    retry.replaceWith(submit)
    showMode()
    changes.textContent = ''
    feedback.textContent = ''
    feedback.classList.remove('cm-bad')
    preview.replaceChildren()
    const input = field.value.trim()
    if (!input) return
    const figure = el('div', 'gal-art')
    figure.setAttribute('aria-busy', 'true')
    preview.append(figure)
    timer = setTimeout(
      async () => {
        if (!active(id)) return
        try {
          let decoded = await state.engine.resolveShare(input)
          if (!active(id)) return
          const notes = []
          if (decoded.identity?.method !== 'mojang') {
            const identity = ctx.officialOnly === false ? null : { method: 'mojang', name: publicationPlayer }
            // Issue a different short code. The private code and editor remain untouched.
            decoded = state.engine.readCode(state.engine.makeCode({ ...decoded, identity }))
            notes.push(c('defaultSkin').replace('{id}', publicationPlayer))
          }
          if (input === ctx.backgroundCode || tokenWithBackground(input)) notes.push(c('defaultBg'))
          // Replacement still needs confirmation even when its explanatory text is muted.
          changes.textContent = notes.filter(Boolean).join(' ')
          const token = /^[2-9A-HJ-NP-Z]{8}$/.test(decoded.code)
            ? decoded.code
            : (await state.engine.issueCodes([decoded.code]))[0]
          if (!active(id)) return
          if (!/^[2-9A-HJ-NP-Z]{8}$/.test(token)) throw Error('failed')
          ctl = new AbortController()
          const info = await community('inspect', { token }, ctl.signal)
          if (!active(id)) return
          if (info.status) return failed({ ...info, message: info.status }, 'galleryPreview')
          if (!info.player || !info.texture || typeof info.reviewFirst !== 'boolean' ||
              typeof info.number !== 'string' || !/^[1-9]\d{7}$/.test(info.number)) throw Error('cmcheckFailed')
          reviewFirst = info.reviewFirst
          showMode(!!notes.length)
          await art.paint(figure, { ...decoded, texture: info.texture }, true)
          if (!active(id)) return
          const label = el('div', 'cm-post-detail')
          label.append(
            el('b', '', info.player),
            el('p', '', t('modelNames')[decoded.model]),
            el('code', '', token),
          )
          preview.append(label)
          candidate = { token, texture: info.texture, player: info.player, notes, number: info.number, reviewFirst }
          submit.disabled = false
          ctx.activity('preview')
        } catch (err) {
          if (!active(id)) return
          failed(err, 'galleryPreview')
        }
      },
      input === code ? 0 : 360,
    )
  }
  field.oninput = change
  field.value = code
  if (code) change()
  else field.focus()
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (!candidate || submit.disabled) return
    const draft = candidate
    const id = version
    if (draft.notes.length && !(await confirmReplacement(ctx, draft))) return
    if (!active(id) || candidate !== draft || submit.disabled) return
    prev.disabled = field.disabled = submit.disabled = true
    submit.setAttribute('aria-busy', 'true')
    try {
      const result = await community('submit', {
        token: draft.token, texture: draft.texture,
        expectedNumber: draft.number, expectedReviewFirst: draft.reviewFirst,
      })
      if (!active(id)) return
      if (!['submitted', 'approved'].includes(result.status)) throw Error('failed')
      const receipt = el('div', 'gal-done cm-receipt')
      const title = c(result.status)
      const detail = result.status === 'submitted' ? t('gallerySent') : c('seeMine')
      if (title) receipt.append(el('h3', '', title))
      receipt.append(el('code', '', candidate.token))
      if (detail) receipt.append(el('p', '', detail))
      receipt.append(
        control('gal-primary', c('mine'), 'grid', done),
        control('', c('back'), 'left', back),
      )
      host.replaceChildren(receipt)
    } catch (err) {
      if (!active(id)) return
      prev.disabled = field.disabled = false
      failed(err, 'gallerySubmit')
    } finally {
      submit.removeAttribute('aria-busy')
    }
  }
}

function confirmReplacement({ c, t }, draft) {
  const box = panel('choice', c('postReview'), t)
  const main = el('div', 'cm-form cm-sensitive')
  const changes = el('div', 'cm-replacements')
  for (const note of draft.notes) if (note) changes.append(el('p', '', note))
  let accepted = false
  const actions = el('div', 'cm-confirm-actions')
  const cancel = control('', c('cancel'), null, () => box.close())
  const confirm = control('gal-primary', c('confirmPost'), 'send', () => {
    accepted = true
    box.close()
  })
  actions.append(cancel, confirm)
  main.append(el('strong', '', c('skinCaption').replace('{id}', draft.player)))
  if (changes.childElementCount) main.append(changes)
  main.append(el('p', '', c('postPrivate')), actions)
  box.append(main)
  const result = new Promise(resolve => box.addEventListener('close', () => resolve(accepted), { once: true }))
  box.present()
  cancel.focus({ preventScroll: true })
  return result
}

function confirmPost(ctx, item, title, body, action, onSuccess) {
  const { c, t } = ctx
  const box = panel('choice', c(title), t)
  const status = el('p', 'cm-form-hint cm-bad')
  status.setAttribute('role', 'alert')
  const go = control(title === 'withdraw' ? 'cm-danger' : 'gal-primary', c('confirm'), null, async () => {
    if (go.disabled) return
    go.disabled = true
    try {
      await action()
      box.close()
      onSuccess()
    } catch (err) {
      status.textContent = errorText(c, err)
      go.disabled = false
    }
  })
  const main = el('div', 'cm-form cm-sensitive')
  main.append(el('strong', '', item.player + ' · ' + item.token), body, status, go)
  box.append(main)
  box.present()
}
export function withdrawPost(ctx, item, refresh) {
  confirmPost(
    ctx,
    item,
    'withdraw',
    el('p', '', ctx.c('withdrawHint')),
    () => community('withdraw', { token: item.token }),
    refresh,
  )
}
export function reportPost(ctx, item, parent) {
  const options = el('div', 'cm-report')
  let reason = 'privacy'
  for (const key of ['privacy', 'abuse', 'ads', 'unsafe', 'discomfort', 'other']) {
    const row = el('label', 'cm-check')
    const choice = el('input')
    choice.type = 'radio'
    choice.name = 'reason'
    choice.checked = reason === key
    choice.onchange = () => {
      reason = key
    }
    row.append(choice, el('span', '', ctx.c('reason' + key)))
    options.append(row)
  }
  confirmPost(
    ctx,
    item,
    'report',
    options,
    () => community('report', { token: item.token, reason }),
    () => parent.message(ctx.c('reported')),
  )
}
