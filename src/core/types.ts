/** Product-agnostic, serialisable configuration. This JSON is what gets priced, stored, sent to Shopify and printed in the PDF. */
export interface Layer {
  id: string; kind: 'text' | 'image'
  x: number; y: number            // centre, normalised 0..1 inside the section
  scale: number; rotation: number // rotation in degrees
  text?: string; font?: string; color?: string
  src?: string; fileName?: string // image data URL (swap for a CDN URL after upload in production)
}
export interface SectionState { bg: string; layers: Layer[] }
export interface Config {
  schema: 1; productId: string
  options: Record<string, string>             // e.g. { size: '10x10', frame: 'silver' }
  sections: Record<string, SectionState>      // independent per-section designs
}
/** Static description of a configurable product. A new product = a new ProductDef, no engine changes. */
export interface OptionValue { id: string; label: string; shopifyVariantId?: string; model?: string; tint?: string }
export interface ProductDef {
  id: string; title: string
  options: { id: string; label: string; values: OptionValue[]; modelKey?: boolean }[]
  sections: { id: string; label: string; uv: { u: number; v: number; w: number; h: number } }[] // region of the texture atlas
  atlasSize: number
  printable: { material: string }       // GLB material that receives the design
  tinted?: { material: string; option: string } // GLB material tinted by an option
}
export interface QuoteLine { label: string; amount: number }
export interface Quote { currency: string; lines: QuoteLine[]; total: number; quotedAt: string }
