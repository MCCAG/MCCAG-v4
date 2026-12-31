// Offline regression for the gallery queue. No canvas, network or user records needed.
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { artwork } from '../studio/gallery-art.js'
import { rigAssets } from '../studio/rig-assets.js'

function target() {
  return {
    isConnected: true,
    closest() { return this },
    setAttribute() {},
    removeAttribute() {},
    replaceChildren(canvas) { this.canvas = canvas },
  }
}

async function checkGallery() {
  const key = 'a'.repeat(64)
  const other = 'b'.repeat(64)
  let requests = 0, atlases = 0, refuse = true
  const engine = {
    async approvedSkin(hash) {
      if (hash === other) return { hash }
      requests++
      if (requests === 1) throw Error('proxyError')
      if (refuse) throw Error('rateError')
      return { hash }
    },
    async loadImage() {
      if (++atlases === 1) throw Error('network')
      return {}
    },
    setArmor() {},
    renderPreview(skin, row, { length }) {
      assert.equal(skin.hash, row.texture)
      return { pose: row.pose, width: length, height: length, setAttribute() {} }
    },
  }
  const t = name => name === 'modelNames' ? { rig: '3D' } : name
  const rig = rigAssets(() => engine, null, () => {})
  const art = artwork({ state: { engine, prepareRig: rig.prepare }, t, fault() {} })
  const [a, b, c] = [target(), target(), target()]
  const cards = new Map([a, b, c].map((host, i) => [host, {
    model: 'rig', pose: i, options: i < 2 ? { helmet: 'iron' } : {}, texture: i < 2 ? key : other,
  }]))
  const stop = art.queue(target(), cards)
  try {
    await wait(0)
    assert.equal(c.canvas.pose, 2, 'an unrelated card may render during a retry')
    await wait(350)
    assert.deepEqual([requests, atlases], [2, 2])
    assert.deepEqual([a.textContent, b.textContent], ['retryLoading', 'retryLoading'])
    refuse = false
    const detail = target()
    await art.paint(detail, cards.get(a), true)
    await wait(0)
    assert.equal(requests, 3, 'repaired thumbnails reuse the opened skin')
    assert.deepEqual([detail.canvas.width, a.canvas.width, b.canvas.width], [1024, 256, 256])
    assert.deepEqual([a.canvas.pose, b.canvas.pose, c.canvas.pose], [0, 1, 2])
  } finally {
    stop()
  }
  refuse = true
  const restricted = target()
  const end = art.queue(target(), new Map([[restricted, cards.get(a)]]))
  await wait(0)
  end()
  assert.equal(restricted.textContent, 'retryLoading', 'do not automatically retry a rate limit')
  assert.equal(requests, 4)
}

const original = globalThis.requestAnimationFrame
globalThis.requestAnimationFrame = callback => queueMicrotask(callback)
try {
  await checkGallery()
} finally {
  if (original === undefined) delete globalThis.requestAnimationFrame
  else globalThis.requestAnimationFrame = original
}
