import type { Config, ProductDef, SectionState } from '../core/types'
import { bump } from '../core/store'

const imgs = new Map<string, HTMLImageElement>()
function getImage(src: string) {
  let im = imgs.get(src)
  if (!im) { im = new Image(); im.onload = bump; im.src = src; imgs.set(src, im) }
  return im.complete && im.naturalWidth ? im : null
}
/** Paints one section into the rect (ox,oy,w,h). Used by the 2D editor, the 3D atlas and the PDF previews. */
export function drawSection(ctx: CanvasRenderingContext2D, sec: SectionState, ox: number, oy: number, w: number, h: number) {
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, w, h); ctx.clip()
  ctx.fillStyle = sec.bg; ctx.fillRect(ox, oy, w, h)
  for (const l of sec.layers) {
    ctx.save(); ctx.translate(ox + l.x * w, oy + l.y * h); ctx.rotate(l.rotation * Math.PI / 180)
    if (l.kind === 'text' && l.text) {
      ctx.font = `700 ${l.scale * h * 0.15}px ${l.font ?? 'Arial'}`; ctx.fillStyle = l.color ?? '#000'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l.text, 0, 0)
    } else if (l.kind === 'image' && l.src) {
      const im = getImage(l.src)
      if (im) { const iw = l.scale * w * 0.5, ih = iw * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih) }
    }
    ctx.restore()
  }
  ctx.restore()
}
export function paintAtlas(ctx: CanvasRenderingContext2D, p: ProductDef, c: Config) {
  const A = p.atlasSize
  for (const s of p.sections) drawSection(ctx, c.sections[s.id], s.uv.u * A, s.uv.v * A, s.uv.w * A, s.uv.h * A)
}
export function sectionDataUrl(sec: SectionState, size = 600) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size
  drawSection(cv.getContext('2d')!, sec, 0, 0, size, size); return cv.toDataURL('image/png')
}
