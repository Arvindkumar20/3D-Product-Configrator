import { useSyncExternalStore } from 'react'
import type { Config, Layer, ProductDef } from './types'

export interface AppState { config: Config; section: string; layerId: string | null; tick: number }
const listeners = new Set<() => void>()
let state: AppState

export function initStore(p: ProductDef) {
  state = { section: p.sections[0].id, layerId: null, tick: 0, config: {
    schema: 1, productId: p.id,
    options: Object.fromEntries(p.options.map(o => [o.id, o.values[0].id])),
    sections: Object.fromEntries(p.sections.map(s => [s.id, { bg: '#ffffff', layers: [] }])) } }
}
export const getState = () => state
export function update(fn: (s: AppState) => AppState) { state = fn(state); listeners.forEach(l => l()) }
export const bump = () => update(s => ({ ...s, tick: s.tick + 1 })) // image finished loading -> repaint
export const useApp = () => useSyncExternalStore(cb => (listeners.add(cb), () => listeners.delete(cb)), getState)

export const setOption = (id: string, v: string) => update(s => ({ ...s, config: { ...s.config, options: { ...s.config.options, [id]: v } } }))
export const setBg = (bg: string) => update(s => patchSection(s, s.section, sec => ({ ...sec, bg })))
export const select = (section: string, layerId: string | null = null) => update(s => ({ ...s, section, layerId }))
export function addLayer(l: Omit<Layer, 'id' | 'x' | 'y' | 'scale' | 'rotation'>) {
  const layer: Layer = { id: crypto.randomUUID(), x: 0.5, y: 0.5, scale: 1, rotation: 0, ...l }
  update(s => ({ ...patchSection(s, s.section, sec => ({ ...sec, layers: [...sec.layers, layer] })), layerId: layer.id }))
}
export const patchLayer = (id: string, p: Partial<Layer>) =>
  update(s => patchSection(s, s.section, sec => ({ ...sec, layers: sec.layers.map(l => l.id === id ? { ...l, ...p } : l) })))
export const removeLayer = (id: string) =>
  update(s => ({ ...patchSection(s, s.section, sec => ({ ...sec, layers: sec.layers.filter(l => l.id !== id) })), layerId: null }))
export const resetSection = () => update(s => ({ ...patchSection(s, s.section, () => ({ bg: '#ffffff', layers: [] })), layerId: null }))

function patchSection(s: AppState, id: string, fn: (x: Config['sections'][string]) => Config['sections'][string]): AppState {
  return { ...s, config: { ...s.config, sections: { ...s.config.sections, [id]: fn(s.config.sections[id]) } } }
}
