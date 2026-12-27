// Shared by the small editor and the renderer. Append new choices to keep MC1 indices stable.
export const itemAngles = ['laItemX', 'laItemY', 'laItemZ', 'raItemX', 'raItemY', 'raItemZ']
export const partScales = ['headScale', 'bodyScale', 'laScale', 'raScale', 'llScale', 'rlScale']
export const materials = ['none', 'leather', 'chainmail', 'iron', 'copper', 'gold', 'diamond', 'netherite']
// Order is part of the MC1 format. Only append entries, including new head-only styles.
export const outfits = ['santa', 'fortune', 'mage', 'royal', 'panda', 'sailor', 'space', 'bunny']
export const hats = ['straw', 'pumpkin', 'headphones', 'graduate', 'reindeer', 'tophat']
export const equipment = [...materials, 'turtle', ...outfits, ...hats]
export const armorRows = materials.length + 1 + outfits.length
export const completeSets = [...materials, ...outfits]
export const armorSlots = {
  helmet: equipment,
  chestplate: completeSets,
  leggings: completeSets,
  boots: completeSets,
}

export function needsArmorAtlas(options) {
  return Object.keys(armorSlots).some(
    (slot) =>
      (!options.onlyHead || slot === 'helmet') &&
      options[slot] &&
      options[slot] !== 'none' &&
      (slot !== 'helmet' || materials.includes(options[slot]) || options[slot] === 'turtle'),
  )
}

// The item sheet is only needed for visible built-in items, never for custom uploads.
export function needsItemAtlas(options) {
  return (
    !options.onlyHead &&
    ['la', 'ra'].some((hand) => options[hand + 'Visible'] && Number.isInteger(options[hand + 'Item']))
  )
}
