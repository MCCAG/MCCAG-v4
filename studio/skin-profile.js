// CSL servers return either a texture key or a record with a hash. Use one safe path segment.
export function textureId(profile) {
  const skins = profile?.skins
  if (!skins || typeof skins !== 'object') return
  for (const entry of Object.values(skins)) {
    const id = typeof entry === 'string' ? entry : entry?.hash
    if (typeof id === 'string' && id !== '.' && id !== '..' && /^[-\w.]{1,160}$/.test(id)) return id
  }
}

// Both the editor and the standalone renderer resolve the same account and URL.
// The caller controls transport, time limits and how a missing profile is reported.
const uuid = /^[a-f\d]{32}$/i
export function validPlayer(name) {
  return typeof name === 'string' && (
    /^\w{1,16}$/.test(name) ||
    (/^[\da-f-]{32,36}$/i.test(name) && uuid.test(name.replaceAll('-', '')))
  )
}

export async function minecraftTexture(name, getJSON) {
  let id = name.replaceAll('-', '')
  if (!uuid.test(id)) {
    const player = await getJSON('https://api.mojang.com/users/profiles/minecraft/' + name, 16384)
    if (typeof player?.id !== 'string' || !uuid.test(player.id)) return
    id = player.id
  }
  const profile = await getJSON('https://sessionserver.mojang.com/session/minecraft/profile/' + id, 131072)
  if (typeof profile?.id !== 'string' || profile.id.toLowerCase() !== id.toLowerCase()) return
  const value = profile.properties?.find?.((p) => p?.name === 'textures')?.value
  if (!value) return
  const url = JSON.parse(atob(value))?.textures?.SKIN?.url
  if (typeof url === 'string' && /^https?:\/\/textures\.minecraft\.net\/texture\/[a-f\d]{32,64}$/i.test(url))
    return url.replace(/^http:/i, 'https:')
}
