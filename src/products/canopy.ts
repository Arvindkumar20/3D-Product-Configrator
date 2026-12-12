import type { ProductDef } from '../core/types'
// Model->size mapping is an assumption (5_5 / 6.5_6.5 / 8_8 => 10x10 / 13x13 / 16x16 ft). Section UV rects assume a 2x2 atlas.
export const canopy: ProductDef = {
  id: 'canopy-10x10', title: 'Custom Logo Canopy Tent', atlasSize: 2048,
  options: [
    { id: 'size', label: 'Size', modelKey: true, values: [
      { id: '10x10', label: "10' x 10'", model: '/models/tent-10x10.glb', shopifyVariantId: '1001' },
      { id: '13x13', label: "13' x 13'", model: '/models/tent-13x13.glb', shopifyVariantId: '1002' },
      { id: '16x16', label: "16' x 16'", model: '/models/tent-16x16.glb', shopifyVariantId: '1003' } ] },
    { id: 'frame', label: 'Frame finish', values: [
      { id: 'silver', label: 'Silver', tint: '#ffffff' }, { id: 'black', label: 'Black', tint: '#2a2a2a' }, { id: 'white', label: 'White', tint: '#f2f2f2' } ] },
  ],
  sections: [
    { id: 'front', label: 'Front', uv: { u: 0, v: 0, w: 0.5, h: 0.5 } },
    { id: 'right', label: 'Right', uv: { u: 0.5, v: 0, w: 0.5, h: 0.5 } },
    { id: 'back', label: 'Back', uv: { u: 0, v: 0.5, w: 0.5, h: 0.5 } },
    { id: 'left', label: 'Left', uv: { u: 0.5, v: 0.5, w: 0.5, h: 0.5 } },
  ],
  printable: { material: 'fabric_Mat' },
  tinted: { material: 'Metal_mat', option: 'frame' },
}
