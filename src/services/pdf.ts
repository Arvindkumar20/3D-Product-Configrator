import { jsPDF } from 'jspdf'
import type { Config, ProductDef, Quote } from '../core/types'
import { sectionDataUrl } from '../render/draw'

/** Production summary. The same Config JSON is embedded on the last page so the order can be re-opened/reproduced. */
export function buildProductionPdf(p: ProductDef, c: Config, q: Quote, preview3d: string | null, orderRef = 'DRAFT'): Blob {
  const d = new jsPDF({ unit: 'mm', format: 'a4' }); let y = 15
  d.setFontSize(18).text(`Production Summary - ${p.title}`, 15, y); y += 8
  d.setFontSize(9).text(`Order ref: ${orderRef}   Generated: ${new Date().toISOString()}   Schema v${c.schema}`, 15, y); y += 8
  d.setFontSize(12).text('Selections', 15, y); y += 6; d.setFontSize(10)
  for (const o of p.options) { d.text(`${o.label}: ${o.values.find(v => v.id === c.options[o.id])?.label}`, 18, y); y += 5 }
  y += 3; d.setFontSize(12).text('Pricing', 15, y); y += 6; d.setFontSize(10)
  for (const l of q.lines) { d.text(l.label, 18, y); d.text(`$${l.amount.toFixed(2)}`, 190, y, { align: 'right' }); y += 5 }
  d.setFont('helvetica', 'bold').text(`Total ${q.currency}`, 18, y); d.text(`$${q.total.toFixed(2)}`, 190, y, { align: 'right' }); d.setFont('helvetica', 'normal'); y += 8
  if (preview3d) { d.addImage(preview3d, 'PNG', 15, y, 90, 60); y += 64 }
  d.addPage(); y = 15; d.setFontSize(12).text('Section artwork', 15, y); y += 6
  p.sections.forEach((s, i) => {
    const sec = c.sections[s.id], x = 15 + (i % 2) * 95, yy = y + Math.floor(i / 2) * 105
    d.setFontSize(10).text(`${s.label} - bg ${sec.bg}, ${sec.layers.length} element(s)`, x, yy)
    d.addImage(sectionDataUrl(sec), 'PNG', x, yy + 2, 85, 85)
    sec.layers.forEach((l, k) => d.setFontSize(7).text(`${l.kind}: ${l.kind === 'text' ? l.text : l.fileName ?? 'image'} @ (${l.x.toFixed(2)},${l.y.toFixed(2)}) x${l.scale.toFixed(2)} r${l.rotation}`, x, yy + 90 + k * 3))
  })
  d.addPage(); d.setFontSize(12).text('Machine-readable configuration', 15, 15); d.setFontSize(6)
  const slim = JSON.stringify(c, (k, v) => (k === 'src' ? '[image-data-omitted]' : v), 1).split('\n')
  d.text(slim.slice(0, 120), 15, 22)
  return d.output('blob')
}
