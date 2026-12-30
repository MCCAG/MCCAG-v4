// Shared by the small editor and the renderer. Append new choices to keep MC1 indices stable.
export const itemAngles = ['laItemX', 'laItemY', 'laItemZ', 'raItemX', 'raItemY', 'raItemZ']
export const partScales = ['headScale', 'bodyScale', 'laScale', 'raScale', 'llScale', 'rlScale']
export const materials = ['none', 'leather', 'chainmail', 'iron', 'copper', 'gold', 'diamond', 'netherite']
// Order is part of the MC1 format. Only append entries, including new head-only styles.
const firstOutfits = ['santa', 'fortune', 'mage', 'royal', 'panda', 'sailor', 'space', 'bunny']
export const hats = ['straw', 'pumpkin', 'headphones', 'graduate', 'reindeer', 'tophat']
// The original icons, textures and helmet indexes are immutable. New silhouettes use their own sheet.
export const tailored = [
  'lion',
  'jade',
  'fox',
  'neon',
  'berry',
  'dino',
  'penguin',
  'bee',
  'detective',
  'pilot',
  'sakura',
  'cosmos',
]
export const outfits = [...firstOutfits, ...tailored]
export const equipment = [...materials, 'turtle', ...firstOutfits, ...hats, ...tailored]
export const armorRows = materials.length + 1 + firstOutfits.length
export const expressions = [
  'none',
  'smile',
  'wink',
  'laugh',
  'love',
  'shy',
  'stars',
  'cat',
  'wow',
  'cry',
  'pout',
  'mad',
  'sleepy',
  'cool',
  'smug',
  'dizzy',
  'classic',
  'bright',
  'glance',
  'closed',
  'sad',
  'grin',
  'blank',
  'sweat',
]
// Display order is independent of stable share-code indices.
export const faceGroups = [
  [
    'none',
    'classic',
    'bright',
    'glance',
    'smile',
    'wink',
    'laugh',
    'grin',
    'shy',
    'closed',
    'sleepy',
    'blank',
    'sad',
    'cry',
    'mad',
    'wow',
  ],
  ['love', 'stars', 'cat', 'cool', 'pout', 'smug', 'sweat', 'dizzy'],
]
// The original MC1 expression fields precede the portrait flag on the wire.
export const originalFaceFields = [
  'expression',
  'faceX',
  'faceY',
  'faceScale',
  'faceCover',
  'faceManual',
  'faceColor',
]
export const faceColors = ['browColor', 'scleraColor', 'pupilColor']
export const faceFields = [...originalFaceFields, ...faceColors]
export const outlineFields = ['outlineWidth', 'outlineColor']
export const outlineRange = [0, 50]
export const stripeRange = [2, 26]
export const faceRanges = { faceX: [-100, 100], faceY: [-100, 100], faceScale: [55, 125] }
export const viewGroups = [
  [0, 9],
  [9, 15],
  [15, 21],
  [21, 24],
]
export const lastView = viewGroups.at(-1)[1] - 1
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
      !tailored.includes(options[slot]) &&
      (slot !== 'helmet' || materials.includes(options[slot]) || options[slot] === 'turtle'),
  )
}

// The trident has its own in-hand model. Its inventory icon is only needed in the picker.
export const tridentId = 1153
export function needsItemAtlas(options) {
  return (
    !options.onlyHead &&
    ['la', 'ra'].some((hand) => {
      const id = options[hand + 'Item']
      return options[hand + 'Visible'] && Number.isInteger(id) && id !== tridentId
    })
  )
}
