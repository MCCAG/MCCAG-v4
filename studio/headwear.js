// Festive accessories use head-local coordinates in skin pixels. Height is measured
// up from the neck. Non-cubic accents rotate about their own centres.
import { accessory } from './wardrobe-hats.js'
import { canvas } from './skin.js'

const blocks = new Map(),
  colours = new Map()
const white = '#fffaf1',
  ice = '#d7e6f5',
  red = '#d4283b',
  ruby = '#931e3e',
  gold = '#ffc83f',
  shine = '#ffeb8c'
const ink = '#23243f',
  plum = '#5c3ca1',
  lilac = '#9567dc',
  mint = '#39d6bc',
  pink = '#ff97a8',
  blue = '#3864b4'
function solid(colour) {
  if (!colours.has(colour)) {
    const tile = canvas(1)
    const g = tile.getContext('2d')
    g.fillStyle = colour
    g.fillRect(0, 0, 1, 1)
    colours.set(colour, tile)
  }
  return colours.get(colour)
}

function build(name) {
  const shape = []
  const add = (colour, x, height, z, w, h, d, roll = 0, tilt = 0) => {
    shape.push({ texture: solid(colour), offset: [x, -height, z], size: [w, h, d], angles: [tilt, 0, roll] })
  }
  const band = (colour, y, w, h, d = w) => add(colour, 0, y, 0, w, h, d)
  const both = (fn) => {
    for (const side of [-1, 1]) fn(side)
  }
  switch (name) {
    case 'santa':
      band('#c8cfe4', 6.82, 10.22, 0.42)
      band(white, 7.62, 10.52, 1.44)
      band('#e4ebfa', 8.35, 10.18, 0.34)
      band(red, 9.5, 9.24, 2.44)
      add('#e83040', -0.1, 11, -0.02, 7.6, 1.42, 7.25)
      add(red, 0.57, 12.03, 0, 5.7, 1.1, 5.42, 5)
      add(ruby, 2.6, 11.85, 0.1, 3.9, 1.93, 4.25, 22)
      add('#e83140', 3.91, 11.05, 1.09, 2.84, 2.34, 3.24, 37)
      add(red, 5.22, 9.64, 2.22, 1.9, 2.68, 2.47, -26)
      add(ice, 5.92, 7.71, 3.5, 2.65, 2.69, 2.73)
      add(white, 5.98, 8.04, 3.81, 2.89, 2.44, 2.56)
      both((s) => add('#ffe8e1', s * 3.96, 7.3, 5.29, 0.62, 0.72, 0.1))
      break
    case 'fortune':
      band(ruby, 7.36, 10.14, 1.65)
      band(red, 8.7, 9.9, 1.5)
      band('#ed3742', 9.66, 8.6, 0.7)
      band(gold, 6.71, 10.42, 0.45)
      band(gold, 9.54, 9.53, 0.49)
      both((s) => {
        add(gold, s * 5.7, 7.86, 0, 2.24, 0.66, 1.1, -s * 11)
        add(gold, s * 7.69, 8.24, 0.02, 3.05, 1.62, 1.28, -s * 11)
        add(shine, s * 7.82, 8.36, 0.69, 2.25, 0.78, 0.18, -s * 11)
        add('#d88621', s * 9.19, 8.56, 0.1, 0.56, 1.25, 1.12)
        add(gold, s * 3.96, 8.04, 5, 0.52, 2.71, 0.44)
        add(gold, s * 2.59, 8.05, 5.05, 0.96, 0.82, 0.38, 45)
        add(gold, s * 1.87, 10.38, 0, 0.65, 0.85, 1)
      })
      add(gold, 0, 8.11, 5.31, 2.35, 2.35, 0.64, 45)
      add('#13a989', 0, 8.12, 5.71, 1.39, 1.39, 0.38, 45)
      add('#a2f8da', -0.27, 8.43, 5.94, 0.43, 0.39, 0.12)
      band(gold, 10.16, 4.1, 0.58, 3.1)
      band(shine, 10.81, 2.2, 0.88, 2.05)
      break
    case 'mage':
      band(ink, 7.35, 13.38, 0.56, 12.18)
      band(plum, 7.76, 12.48, 0.4, 11.22)
      band(plum, 8.57, 9.15, 1.4)
      band('#492985', 9.37, 8.3, 0.78)
      band(gold, 9.86, 7.64, 0.55)
      band(plum, 10.71, 6.8, 1.44)
      add(lilac, -0.31, 11.82, 0, 5.59, 1.18, 5.46, -8)
      add(plum, -1.05, 12.92, 0, 4.61, 1.33, 4.12, -12)
      add('#482e8c', -2.61, 13.58, 0, 4.03, 1.25, 2.76, -8)
      add(plum, -4.35, 13.21, 0, 2.65, 1.13, 1.65, 19)
      add(shine, -5.49, 12.32, 0.2, 1.22, 1.22, 1.21, 45)
      add(gold, 0, 8.57, 4.7, 1.65, 1.65, 0.5, 45)
      add(mint, 0, 8.57, 5.01, 0.97, 0.97, 0.27, 45)
      break
    case 'royal':
      band('#b87322', 6.97, 10.2, 0.65)
      band(gold, 7.82, 10.41, 1.27)
      band(shine, 8.38, 10.49, 0.27)
      for (const x of [-4.61, 0, 4.61])
        for (const z of [-4.61, 4.61]) {
          add(gold, x, 9.04, z, 1.14, 1.6, 1.13)
          add(shine, x, 10.11, z, 1.17, 1.17, 1.14, 45)
        }
      both((s) => {
        add(gold, s * 4.61, 9.06, 0, 1.16, 1.72, 1.17)
        add(mint, s * 2.62, 7.76, 5.29, 0.8, 0.8, 0.3, 45)
      })
      add('#bc7120', 0, 7.84, 5.27, 1.8, 1.8, 0.55, 45)
      add('#ed2c60', 0, 7.84, 5.62, 1.18, 1.18, 0.43, 45)
      break
    case 'panda':
    case 'bunny':
      band(ice, 7.12, 10.26, 0.73)
      band(white, 8.18, 10.52, 1.61)
      band(white, 9.3, 9.48, 0.7)
      both((s) => {
        add(white, s * 4.83, 4.23, 0.18, 1, 6.1, 9.62)
        add(pink, s * 3.65, 7.59, 5.33, 0.94, 0.43, 0.22)
        add(ink, s * 2.42, 8.29, 5.35, 0.76, 0.82, 0.25)
        if (name === 'panda') {
          add(ink, s * 3.79, 9.67, -1.04, 2.79, 2.77, 2.2, s * 13)
          add('#47455d', s * 3.86, 9.8, 0.1, 1.38, 1.28, 0.27, s * 13)
        } else {
          add(white, s * 2.75, 11.45, 0.15, 2.14, 5.88, 1.88, s * 12)
          add(pink, s * 2.75, 11.56, 1.12, 1, 4.21, 0.15, s * 12)
        }
      })
      add(name === 'panda' ? ink : pink, 0, 7.73, 5.36, 1.05, 0.59, 0.28)
      break
    case 'sailor':
      band(ink, 7.27, 10.19, 1.06)
      add(ink, 0, 6.99, 5.67, 8.36, 0.51, 2.04)
      add(gold, 0, 7.64, 5.12, 9.95, 0.3, 0.21)
      band(ice, 8.11, 10.67, 0.8)
      band(white, 8.96, 11.25, 1.42, 10.89)
      band(white, 9.82, 9.7, 0.57)
      add(blue, 0, 8.71, 5.53, 2.65, 2.14, 0.49)
      add(gold, 0, 8.72, 5.84, 0.48, 1.65, 0.34)
      add(gold, 0, 8.21, 5.84, 1.64, 0.49, 0.31)
      add(shine, 0, 9.29, 5.87, 0.97, 0.39, 0.33)
      break
    case 'space':
      band(white, 7.82, 10.32, 2.1)
      band(ice, 9.14, 8.95, 0.61)
      band(white, 0.14, 10.26, 1.05)
      add(white, 0, 3.97, -4.95, 10.17, 7.69, 1.13)
      both((s) => {
        add(ice, s * 4.95, 3.69, 0, 0.94, 7.32, 10.15)
        add('#5371a0', s * 5.61, 3.79, -0.43, 0.84, 3.19, 3.19)
        add(mint, s * 6.12, 3.78, -0.46, 0.28, 2.03, 2.04)
        add(ink, s * 4.48, 3.82, 5.21, 0.86, 6.33, 0.57)
      })
      for (const h of [6.78, 0.79]) add(ink, 0, h, 5.27, 8.67, 0.62, 0.59)
      add(mint, 0, 7.84, 5.25, 3.25, 0.46, 0.29)
      add(ink, -5.58, 7.27, -0.48, 0.33, 4.59, 0.34)
      add('#fa5460', -5.58, 9.69, -0.48, 0.92, 0.93, 0.89)
      break
    case 'straw':
      band('#bb7137', 7.28, 13.38, 0.63, 12.38)
      band('#f8d377', 7.69, 14, 0.52, 13.19)
      band('#efb151', 8.94, 9.58, 2.32)
      band(red, 8.56, 9.9, 1.09)
      band('#ffdb89', 10.32, 8.32, 0.64)
      break
    case 'pumpkin':
      band('#e66c25', 7.81, 10, 2.16)
      band('#ffa538', 9.46, 9.13, 1.45)
      band('#ed8924', 10.47, 7.89, 0.61)
      for (const x of [-3.4, 0, 3.4]) add('#ff9420', x, 8.66, 0, 2.4, 3.61, 10.18)
      both((s) => {
        add(ink, s * 2.2, 9.1, 5.16, 1.27, 0.92, 0.4, s * 17)
        add(ink, s * 1.13, 7.88, 5.16, 0.83, 0.53, 0.4)
      })
      add(ink, 0, 7.57, 5.14, 1.84, 0.57, 0.37)
      add('#588845', 0, 11.3, 0, 1.3, 1.64, 1.28, 16)
      add('#8bcc54', 1.27, 11.02, 0.37, 2.16, 0.5, 1.03, 9)
      break
    case 'headphones':
      add(ink, 0, 9.15, 0, 10.52, 0.97, 2.44)
      both((s) => {
        add(ink, s * 5.13, 6.57, 0, 0.93, 5.64, 2.44)
        add('#614c8c', s * 5.53, 4.13, 0, 1.93, 4.32, 4.02)
        add(pink, s * 6.68, 4.13, 0, 0.58, 3.28, 3.16)
        add(ink, s * 3.69, 10.16, 0.12, 2.47, 2.05, 1.99, -s * 12)
        add(ink, s * 4.24, 11.35, 0.12, 1.3, 0.94, 1.66, -s * 12)
        add(pink, s * 3.84, 10.18, 1.16, 1.26, 1.17, 0.22, -s * 12)
      })
      break
    case 'graduate':
      band(ink, 7.89, 10, 2.1)
      band('#383656', 9.21, 12.58, 0.64)
      band(ink, 9.55, 12.58, 0.24)
      add(gold, 3.37, 9.81, 0.27, 6.77, 0.26, 0.38)
      add(gold, 6.59, 7.69, 0.27, 0.38, 4.41, 0.38)
      add(shine, 6.59, 5.26, 0.27, 0.9, 1.58, 0.91)
      break
    case 'reindeer':
      add(ruby, 0, 8.99, 0, 10.02, 0.78, 2.4)
      both((s) => {
        add('#844630', s * 3.55, 10.92, 0, 1.1, 4.72, 1.42, s * 19)
        add('#ac623c', s * 4.81, 11.65, 0, 2.74, 0.96, 1.25)
        add('#b97145', s * 5.94, 12.63, 0, 0.96, 2.42, 1.21, s * 12)
        add('#e69f65', s * 4.16, 13.72, 0, 0.92, 1.62, 1.05)
        add('#a95934', s * 5.12, 8.86, 0, 2.72, 1.31, 1.44, -s * 25)
        add('#fec38d', s * 5.13, 8.83, 0.74, 1.95, 0.65, 0.23, -s * 25)
        add(red, s * 4.67, 8.75, 1.29, 1.72, 1.6, 1.62)
        add(gold, s * 4.67, 7.58, 1.41, 0.93, 1.03, 1.02)
      })
      break
    case 'tophat':
      band(ink, 7.48, 12, 0.82)
      band('#343653', 10.35, 8.83, 5.24)
      band(ruby, 8.71, 9.06, 1.34)
      band(ink, 12.99, 9.35, 0.53)
      add(gold, -2.42, 8.68, 4.65, 1.19, 1.15, 0.45, 45)
      break
    default:
      accessory(name, add, band, both)
  }
  return shape
}
export function headwear(name) {
  if (!blocks.has(name)) blocks.set(name, build(name))
  return blocks.get(name)
}
