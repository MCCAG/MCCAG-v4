// Keep the preview, the optimized editor and the standalone file in the same cascade order.
export function galleryStyles(read) {
  return read('studio/gallery.css').replace(
    /@import\s+['"]\.\/([a-z-]+\.css)['"]\s*;/g,
    (_, file) => read('studio/' + file),
  )
}
