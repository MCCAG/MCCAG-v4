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
export function tint(button, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) color='#c33d52'
  const linear = [1,3,5].map(i => {
    const n=parseInt(color.slice(i,i+2),16)/255
    return n<=.04045?n/12.92:((n+.055)/1.055)**2.4
  })
  const lum=linear[0]*.2126+linear[1]*.7152+linear[2]*.0722
  button.style.backgroundColor=color
  button.style.color=lum > .179 ? '#0a101a' : '#fff'
}
// Calendar keys are stable configuration values. The public UI uses the configured copy.
export const holidays = {
  newyear:'元旦', spring:'春节', lantern:'元宵节', valentine:'情人节', qingming:'清明节',
  labour:'劳动节', children:'儿童节', dragon:'端午节', qixi:'七夕节', autumn:'中秋节',
  national:'国庆节', chongyang:'重阳节', halloween:'万圣节', winter:'冬至', christmas:'圣诞节', custom:'自定义日期',
}
