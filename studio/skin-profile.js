// CSL servers return either a texture key or a record with a hash. Use one safe path segment.
export function textureId(profile) {
  const skins = profile?.skins
  if (!skins || typeof skins !== 'object') return
  for (const entry of Object.values(skins)) {
    const id = typeof entry === 'string' ? entry : entry?.hash
    if (typeof id === 'string' && id !== '.' && id !== '..' && /^[-\w.]{1,160}$/.test(id)) return id
  }
}
