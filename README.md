# Interactive Canopy Configurator (React + TypeScript + Three.js)

```bash
npm install && npm run dev      # http://localhost:5173
npm run build                   # type-check + production build
```
Embed: `<iframe src="https://YOUR_DEMO_URL" style="width:100%;height:700px;border:0"></iframe>` and listen on the host page for
`window.addEventListener('message', e => e.data.type === 'configurator:add-to-cart' && fetch('/cart/add.js', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(e.data.payload)}))`.

## Architecture
| Layer | Files | Role |
|---|---|---|
| Data model | `core/types.ts` | `Config` (serialisable JSON: options + per-section layers) and `ProductDef` (declarative product description) |
| State | `core/store.ts` | Tiny external store (`useSyncExternalStore`); the single source of truth |
| Rendering | `render/draw.ts`, `render/Viewer3D.tsx` | One `drawSection()` paints the 2D editor, the 3D texture atlas and the PDF thumbnails |
| Services | `services/pricing.ts`, `shopify.ts`, `pdf.ts` | Interfaces + mock implementations; UI never contains prices |
| UI | `ui/*` | Panel, 2D editor, composition root (`App.tsx`) |

**2D/3D sync:** both views read the same `Config`. Editing (drag/colour/text) updates the store -> `paintAtlas` redraws one canvas -> `CanvasTexture.needsUpdate` -> on-demand render. No duplicated state.
**Reusability:** a new product is a new `ProductDef` (options, models, section->UV regions, printable/tinted material names). Engine code is product-agnostic.
**Pricing:** `PricingService` interface; `MockPricingService` encodes rules (size base, finish, per printed section, per image/text). Swap in `HttpPricingService` for a real API. Quotes are debounced, race-guarded, and re-requested at add-to-cart.
**Shopify:** `buildCartPayload` emits an Ajax Cart `/cart/add.js` payload (variant per size; config, quote and PDF reference as hidden `_` properties). Note: Shopify cannot take a client-supplied price; with a real store, the quote must be applied server-side (Cart Transform Function / Draft Order / per-quote variant). The `_quote_*` properties exist so the backend can verify.
**PDF:** `buildProductionPdf` (jsPDF) - selections, price lines, 3D preview, per-section artwork + layer coordinates, and the embedded config JSON. In production, upload the blob and pass its URL in `_production_pdf`.
**Performance:** render-on-demand (no idle loop), DPR cap, debounced pricing, resource disposal on unmount.

## Assumptions / limitations (read before reviewing)
- **Not built or run in the authoring environment** (no npm network access). `npm install && npm run build` has not been executed; expect to fix minor type errors.
- GLB mesh/material names are real (`fabric_Mat`, `Inner_fabric`, `Metal_mat`), but the **UV layout of `fabric_Mat` was not inspected**. Sections are mapped to a 2x2 atlas in `products/canopy.ts`; adjust `uv` rects after checking the UVs (artwork may appear mirrored/misplaced until then).
- Model->size mapping (5_5/6.5_6.5/8_8 -> 10/13/16 ft) is assumed. Shopify variant IDs are placeholders.
- Not done: clicking a section on the 3D model to select it, undo/redo, image upload to a CDN, live-demo hosting, comparison against the reference site (it could not be fetched).
