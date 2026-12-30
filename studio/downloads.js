// Freeze the selected pose, frame and resolution before the first async asset load.
// Keep image/canvas references intact while copying the editable joint and colour arrays.
function filename(model, options, format) {
  const parts = ['MCCAG', model]
  if (model === 'chibi') parts.push(options.animate ? options.motion : options.still)
  if (model === 'sprite') parts.push(options.pose)
  if (model === 'rig') parts.push('view' + (options.view + 1))
  if (options.shape === 'clear') parts.push('transparent')
  return parts.filter(Boolean).join('-') + '.' + format.toLowerCase()
}

async function saveViews(engine, skin, snapshot, progress, site) {
  const { options, size } = snapshot
  const codes = engine.presets.map((_, index) =>
    engine.makeCode({ ...snapshot, options: engine.setView({ ...options }, index) }),
  )
  const blob = await engine.viewsZip(skin, options, size,
    (v) => progress(Math.round(v * codes.length) + ' / ' + codes.length), engine.png)
  engine.saveFile(blob, 'MCCAG-3D-' + size + 'px.zip')
  engine.celebrate('save')
  engine.issueCodes(codes).then(tokens => site.save('rig', tokens, 'zip')).catch(() => site.fault('save', true))
}

export async function saveSnapshot({ engine, skin, snapshot, allViews, prepareShare, prepareRig, progress, site }) {
  const { model, size, format, phase } = snapshot
  const options = Object.fromEntries(
    Object.entries(snapshot.options).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v]),
  )
  const frozen = { ...snapshot, options }
  if (model === 'rig' && !(await prepareRig(allViews ? { ...options, onlyHead: false } : options))) return
  if (allViews) return saveViews(engine, skin, frozen, progress, site)

  const showSaved = prepareShare(frozen, true)
  const transparent = options.shape === 'clear'
  let blob
  if (format === 'PNG') {
    blob = await engine.png(engine.render(skin, model, options, size, { transparent, phase }))
  } else {
    const encode = format === 'APNG' ? engine.apng : engine.gif
    blob = await encode(skin, options, size, transparent, (v) => progress(Math.round(v * 100) + '%'), engine.png)
  }
  const name = filename(model, options, format)
  engine.saveFile(blob, name)
  showSaved(blob, name)
}
