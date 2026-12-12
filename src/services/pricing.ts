import type { Config, ProductDef, Quote, QuoteLine } from '../core/types'
/** The UI only depends on this interface. Swap MockPricingService for HttpPricingService when the real API exists. */
export interface PricingService { quote(c: Config): Promise<Quote> }

export class HttpPricingService implements PricingService {
  constructor(private baseUrl: string) {}
  async quote(c: Config): Promise<Quote> {
    const r = await fetch(`${this.baseUrl}/quote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) })
    if (!r.ok) throw new Error(`Pricing API ${r.status}`)
    return r.json()
  }
}
// Mock "server-side" rule set. Lives in the service layer, never in components.
const RULES = {
  base: { '10x10': 349, '13x13': 549, '16x16': 849 } as Record<string, number>,
  frame: { silver: 0, black: 40, white: 25 } as Record<string, number>,
  perPrintedSection: 29, perImage: 15, perText: 5,
}
export class MockPricingService implements PricingService {
  constructor(private product: ProductDef, private latencyMs = 250) {}
  async quote(c: Config): Promise<Quote> {
    await new Promise(r => setTimeout(r, this.latencyMs))
    const lines: QuoteLine[] = []
    const size = this.product.options.find(o => o.id === 'size')!.values.find(v => v.id === c.options.size)
    lines.push({ label: `Tent ${size?.label}`, amount: RULES.base[c.options.size] ?? 0 })
    const fin = RULES.frame[c.options.frame] ?? 0
    if (fin) lines.push({ label: `Frame finish: ${c.options.frame}`, amount: fin })
    let printed = 0, images = 0, texts = 0
    for (const s of Object.values(c.sections)) {
      if (s.layers.length || s.bg.toLowerCase() !== '#ffffff') printed++
      for (const l of s.layers) l.kind === 'image' ? images++ : texts++
    }
    if (printed) lines.push({ label: `Printed sections x${printed}`, amount: printed * RULES.perPrintedSection })
    if (images) lines.push({ label: `Logo/image uploads x${images}`, amount: images * RULES.perImage })
    if (texts) lines.push({ label: `Text elements x${texts}`, amount: texts * RULES.perText })
    return { currency: 'USD', lines, total: lines.reduce((a, l) => a + l.amount, 0), quotedAt: new Date().toISOString() }
  }
}
