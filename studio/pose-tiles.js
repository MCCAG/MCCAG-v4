import { faceFields, needsArmorAtlas } from './rig-options.js'
import { setView, presets } from './quick.js'

// Keep one skin / outfit cache. Draw only the open group and yield between tiles.
// The main preview always gets its frame before these supplementary views.
export function poseTiles(host, state, options, still) {
  let visible = !globalThis.IntersectionObserver
  const basic = () =>
    state.usingSample &&
    !options.outlineWidth &&
    options.expression === 'none' &&
    ['helmet', 'chestplate', 'leggings', 'boots'].every((part) => options[part] === 'none')
  let revision = 0
  let frame = 0
  let observer
  const stop = () => {
    revision++
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  }
  const draw = () => {
    stop()
    if (!host.isConnected || !state.skin || !state.engine) return
    const { skin, engine } = state
    const o = { ...options }
    const tiles = [...host.querySelectorAll('button[data-choice]')]
    if (basic()) {
      for (const tile of tiles) {
        if (!tile.firstChild.classList.contains('still-tile'))
          tile.firstChild.replaceWith(still(+tile.dataset.choice))
      }
      delete state.rigTiles
      return
    }
    const key = [
      o.arms,
      o.coat,
      o.layer,
      o.voxelLayer,
      o.connectedJoints,
      o.ambient,
      o.ambientColor,
      o.light,
      o.lightColor,
      o.sun,
      o.elevation,
      o.shadows,
      o.floor,
      o.floorColor,
      o.helmet,
      o.chestplate,
      o.leggings,
      o.boots,
      o.outlineWidth,
      o.outlineColor,
      ...faceFields.map((k) => o[k]),
    ].join('/')
    if (state.rigTiles?.skin !== skin || state.rigTiles.key !== key) state.rigTiles = { skin, key, tiles: [] }
    const cache = state.rigTiles.tiles
    const queue = []
    for (const tile of tiles) {
      const index = +tile.dataset.choice
      if (cache[index]) {
        if (tile.firstChild !== cache[index]) tile.firstChild.replaceWith(cache[index])
      } else queue.push([tile, index])
    }
    function next() {
      frame = 0
      if (!visible || state.skin !== skin || !host.isConnected || !queue.length) return
      const [tile, index] = queue.shift()
      const preview = setView({ ...o, raItem: 'none', laItem: 'none' }, index)
      const c = engine.render(skin, 'rig', preview, 144, { transparent: true, quick: true, thumb: true })
      c.setAttribute('aria-hidden', 'true')
      cache[index] = c
      tile.firstChild.replaceWith(c)
      if (queue.length) frame = requestAnimationFrame(next)
    }
    if (!visible || !queue.length) return
    const ticket = revision
    const run = () => {
      if (ticket === revision) frame = requestAnimationFrame(next)
    }
    const hasBody = queue.some(([, i]) => !presets[i][0])
    const look = { ...o, onlyHead: !hasBody, raItem: 'none', laItem: 'none' }
    if (needsArmorAtlas(look)) {
      state.prepareRig(look).then((ready) => {
        if (ticket !== revision) return
        if (ready) run()
        else for (const [tile, index] of queue) tile.firstChild.replaceWith(still(index))
      })
    } else run()
  }
  if (!visible) {
    observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        draw()
      },
      { rootMargin: '32px' },
    )
    observer.observe(host)
  }
  return {
    basic,
    draw,
    close() {
      stop()
      observer?.disconnect()
    },
  }
}
