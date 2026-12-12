import type { Config, ProductDef, Quote } from '../core/types'
/** Shape of Shopify's Ajax Cart API /cart/add.js payload. Config + quote ride along as line-item properties. */
export interface CartPayload { items: { id: string; quantity: number; properties: Record<string, string> }[] }

export function buildCartPayload(p: ProductDef, c: Config, q: Quote, pdfUrl?: string): CartPayload {
  const variant = p.options.find(o => o.modelKey)!.values.find(v => v.id === c.options.size)!.shopifyVariantId!
  return { items: [{ id: variant, quantity: 1, properties: {
    // Keys starting with "_" are hidden from the customer in Shopify's cart/checkout but visible on the order.
    _config: JSON.stringify(c), _quote_total: String(q.total), _quote_lines: JSON.stringify(q.lines),
    _quoted_at: q.quotedAt, ...(pdfUrl ? { _production_pdf: pdfUrl } : {}),
    Size: c.options.size, 'Frame finish': c.options.frame } }] }
}
export interface CartAdapter { addToCart(payload: CartPayload): Promise<void> }

/** Mock: posts to the parent page when embedded in an iframe (the host page / theme script performs the real /cart/add.js). */
export class PostMessageCartAdapter implements CartAdapter {
  async addToCart(payload: CartPayload) {
    const msg = { type: 'configurator:add-to-cart', payload }
    if (window.parent !== window) window.parent.postMessage(msg, '*') // restrict targetOrigin in production
    console.info('[mock shopify] add to cart', msg)
  }
}
/** Real storefront adapter for same-origin use (not wired by default). */
export class AjaxCartAdapter implements CartAdapter {
  async addToCart(payload: CartPayload) {
    const r = await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (!r.ok) throw new Error(`Shopify cart ${r.status}`)
  }
}
