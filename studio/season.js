// Shared by the editor and the console. All windows use UTC+8 calendar days.
const fixed = {newyear:'01-01',valentine:'02-14',labour:'05-01',children:'06-01',national:'10-01',halloween:'10-31',christmas:'12-25'}
export const dayMs = 86400000
export const siteOffset = dayMs / 3
export const todayAt = (now = Date.now()) => new Date(now + siteOffset).toISOString().slice(0,10)
export function validDay(s) {
  return typeof s === 'string' && /^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s
}
export function windowAt(row, calendar, year) {
  const id = row?.holiday
  let date
  if (id === 'custom') {
    if (!validDay(row.date) || (!row.annual && +row.date.slice(0,4) !== year) || +row.date.slice(0,4) > year) return
    date = row.annual ? year + row.date.slice(4) : row.date
  } else {
    const md = fixed[id] || calendar?.[year]?.[id]
    if (!md) return
    date = year + '-' + md
  }
  if (!validDay(date) || ![row.before,row.after].every(n => Number.isInteger(n) && n >= 0 && n <= 60)) return
  const stamp = Date.parse(date)
  const shift = days => new Date(stamp + days * dayMs).toISOString().slice(0,10)
  return { date, start:shift(-row.before), end:shift(row.after) }
}
export function windows(row, calendar, day) {
  const year = Number(day.slice(0,4))
  return [year-1,year,year+1].map(y => windowAt(row, calendar, y)).filter(Boolean)
}
export function matches(row, calendar, day) {
  return !!row?.enabled && windows(row,calendar,day).some(x=>x.start<=day && day<=x.end)
}
export function recommendation(site, day) {
  const rows = site?.recommendations
  if (!Array.isArray(rows)) return
  for (let i = rows.length-1; i >= 0; i--) {
    const row = rows[i]
    if (matches(row,site.calendar,day) && row.labels?.zh && /^MC1[0-9a-zA-Z]{4,860}$/.test(row.code)) return row
  }
}
export function buttonText(row, lang) {
  const labels = row.labels
  return labels[lang] || labels[lang.split('-')[0]] || labels.en || labels.zh
}
// The configured colour is a seed. CSS chooses between the two palettes, so
// a manual theme change and the automatic day/night switch need no extra work.
const mix = (a, b, weight) => a.map((n, i) => Math.round(n + (b[i] - n) * weight))
const hex = rgb => '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('')
function luminance(rgb) {
  const [r, g, b] = rgb.map(v => {
    const n = v / 255
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
  })
  return r * .2126 + g * .7152 + b * .0722
}
export function holidayPalette(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) color = '#c33d52'
  const input = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
  const low = Math.min(...input)
  const range = Math.max(...input) - low
  // Bring out the hue of dark colours without oversaturating near-neutral greys.
  const pure = input.map(v => 128 + (v - low - range / 2) * 254 / Math.max(range, 92))
  const hue = mix(pure, input, .25)
  const white = [255, 255, 255]
  const ink = [19, 31, 54]
  const day = mix(white, hue, .145)
  const night = mix(ink, hue, .24)
  let text = mix(ink, hue, .77)
  // Yellow, cyan and user-picked pastels need darker lettering on a light chip.
  const target = (luminance(day) + .05) / 4.8 - .05
  while (luminance(text) > target) text = mix(text, ink, .09)
  return {
    day: [hex(mix(white, hue, .04)), hex(day), hex(mix(white, hue, .34)), hex(text)],
    night: [hex(night), hex(mix(ink, hue, .16)), hex(mix(mix(ink, hue, .52), white, .17)), hex(mix(white, hue, .29))],
  }
}
export function tint(button, color) {
  for (const [mode, [top, bottom, edge, ink]] of Object.entries(holidayPalette(color))) {
    button.style.setProperty('--gift-' + mode, 'linear-gradient(160deg, ' + top + ', ' + bottom + ')')
    button.style.setProperty('--gift-' + mode + '-edge', edge)
    button.style.setProperty('--gift-' + mode + '-text', ink)
  }
}
// Calendar keys are stable configuration values. The public UI uses the configured copy.
export const holidays = {
  newyear:'元旦', spring:'春节', lantern:'元宵节', valentine:'情人节', qingming:'清明节',
  labour:'劳动节', children:'儿童节', dragon:'端午节', qixi:'七夕节', autumn:'中秋节',
  national:'国庆节', chongyang:'重阳节', halloween:'万圣节', winter:'冬至', christmas:'圣诞节', custom:'自定义日期',
}
