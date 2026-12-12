import { useEffect, useRef } from 'react'
import { useApp, getState, patchLayer, select } from '../core/store'
import { drawSection } from '../render/draw'

const S = 560
/** 2D editor: draws the selected section with the SAME drawSection() the 3D texture uses; drag edits go straight to the store. */
export function Editor2D() {
  const { config, section, layerId, tick } = useApp()
  const cv = useRef<HTMLCanvasElement>(null); const drag = useRef<string | null>(null)
  const sec = config.sections[section]

  useEffect(() => {
    const ctx = cv.current!.getContext('2d')!; ctx.clearRect(0, 0, S, S); drawSection(ctx, sec, 0, 0, S, S)
    const l = sec.layers.find(x => x.id === layerId)
    if (l) { ctx.strokeStyle = '#2563eb'; ctx.setLineDash([6, 4]); ctx.strokeRect(l.x * S - 40, l.y * S - 40, 80, 80) }
  }, [sec, layerId, tick])

  const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
  const down = (e: React.PointerEvent) => {
    const p = pos(e); const hit = [...sec.layers].reverse().find(l => Math.hypot(l.x - p.x, l.y - p.y) < 0.12 * Math.max(0.6, l.scale))
    select(section, hit?.id ?? null); drag.current = hit?.id ?? null; if (hit) cv.current!.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => { if (!drag.current) return; const p = pos(e)
    patchLayer(drag.current, { x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) }) }
  return <canvas ref={cv} width={S} height={S} className="editor" onPointerDown={down} onPointerMove={move}
    onPointerUp={() => { drag.current = null }} aria-label={`2D editor for ${section}`} />
}
void getState
