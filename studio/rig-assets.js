import { needsArmorAtlas, needsItemAtlas } from './rig-options.js'

// Only visible equipment needs textures. Coalesce quick clicks, and allow a retry
// after a failed request. A failed texture must never silently disappear on export.
export function rigAssets(engine, offline, fault) {
  function resource(file, data, install) {
    let pending
    return () => {
      if (!engine()) return Promise.resolve(false)
      pending ??= engine()
        .loadImage(data || 'Resources/' + file)
        .then((image) => {
          install(engine(), image)
          return true
        })
        .catch(() => {
          pending = null
          fault()
          return false
        })
      return pending
    }
  }
  const armor = resource('Equipment.png?v=46a', offline?.armor, (e, image) => e.setArmor(image))
  const items = resource('Items.png', offline?.items, (e, image) => e.setItems(image))
  // Galleries can share a bounded retry for each atlas across the visible page.
  async function prepare(o, acquire = load => load()) {
    const textures = []
    if (needsArmorAtlas(o)) textures.push(acquire(armor))
    if (needsItemAtlas(o)) textures.push(acquire(items))
    return (await Promise.all(textures)).every(Boolean)
  }
  return { armor, items, prepare }
}
