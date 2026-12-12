import { useApp, setOption, setBg, select, addLayer, patchLayer, removeLayer, resetSection } from '../core/store'
import type { ProductDef } from '../core/types'

const FONTS = ['Arial', 'Georgia', 'Impact', 'Courier New', 'Trebuchet MS']
export function Panel({ product }: { product: ProductDef }) {
  const { config, section, layerId } = useApp(); const sec = config.sections[section]; const layer = sec.layers.find(l => l.id === layerId)
  const upload = (f?: File) => { if (!f) return; const r = new FileReader()
    r.onload = () => addLayer({ kind: 'image', src: String(r.result), fileName: f.name, scale: 1 } as never); r.readAsDataURL(f) }
  return <div className="panel">
    {product.options.map(o => <div key={o.id} className="group"><h4>{o.label}</h4>
      <div className="chips">{o.values.map(v => <button key={v.id} className={config.options[o.id] === v.id ? 'on' : ''} onClick={() => setOption(o.id, v.id)}>{v.label}</button>)}</div></div>)}
    <div className="group"><h4>Section</h4><div className="chips">
      {product.sections.map(s => <button key={s.id} className={s.id === section ? 'on' : ''} onClick={() => select(s.id)}>{s.label}</button>)}</div></div>
    <div className="group"><h4>Background colour</h4><input type="color" value={sec.bg} onChange={e => setBg(e.target.value)} /></div>
    <div className="group"><h4>Add</h4><div className="chips">
      <button onClick={() => addLayer({ kind: 'text', text: 'Your Text', font: 'Arial', color: '#111111' })}>+ Text</button>
      <label className="btn">+ Image/logo<input hidden type="file" accept="image/*" onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} /></label>
      <button onClick={resetSection}>Reset section</button></div></div>
    {layer && <div className="group"><h4>Selected element</h4>
      {layer.kind === 'text' && <>
        <input value={layer.text} onChange={e => patchLayer(layer.id, { text: e.target.value })} />
        <select value={layer.font} onChange={e => patchLayer(layer.id, { font: e.target.value })}>{FONTS.map(f => <option key={f}>{f}</option>)}</select>
        <input type="color" value={layer.color} onChange={e => patchLayer(layer.id, { color: e.target.value })} /></>}
      <label>Size <input type="range" min="0.2" max="3" step="0.05" value={layer.scale} onChange={e => patchLayer(layer.id, { scale: +e.target.value })} /></label>
      <label>Rotate <input type="range" min="-180" max="180" value={layer.rotation} onChange={e => patchLayer(layer.id, { rotation: +e.target.value })} /></label>
      <button className="danger" onClick={() => removeLayer(layer.id)}>Delete element</button></div>}
  </div>
}
