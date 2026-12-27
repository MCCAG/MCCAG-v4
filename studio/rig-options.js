// Shared by the small editor and the renderer. Append new choices to keep MC1 indices stable.
export const itemAngles = ['laItemX', 'laItemY', 'laItemZ', 'raItemX', 'raItemY', 'raItemZ']
export const partScales = ['headScale', 'bodyScale', 'laScale', 'raScale', 'llScale', 'rlScale']
export const materials = ['none', 'leather', 'chainmail', 'iron', 'copper', 'gold', 'diamond', 'netherite']
export const armorSlots = {
  helmet: [...materials, 'turtle'],
  chestplate: materials,
  leggings: materials,
  boots: materials,
}
