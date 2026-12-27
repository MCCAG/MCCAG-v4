export const $ = (selector) => document.querySelector(selector)
export const $$ = (selector) => Array.from(document.querySelectorAll(selector))

export function storage(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(key)
    if (val === null) localStorage.removeItem(key)
    else localStorage.setItem(key, val)
  } catch {}
}
