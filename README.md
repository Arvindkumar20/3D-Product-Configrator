# Interactive Product Configurator — 10x10 Canopy Tent

A reusable, embeddable product configurator built with **React + TypeScript + Three.js**. It replicates the core experience of the reference page (custom logo canopy tent): per-section customization with text, image uploads, colors and positioning, a synchronized 2D editor and 3D preview, dynamic pricing through a service layer, a Shopify cart hand-off, and a production PDF.

> **Status:** The code was written without npm network access, so `npm install`, the build and a browser run have **not** been executed by the author. See [Known limitations](#known-limitations) before reviewing.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build -> dist/
npm run preview    # serve the production build
```

Requires Node 18+.

## Requirements coverage

| Assignment requirement | Where / how |
|---|---|
| React + TypeScript | Whole `src/` tree, `strict` mode |
| Replicate main configurator experience | Size + frame options, 3D tent from the supplied GLBs, per-side print design, live price, add to cart |
| Sections customized independently | `Config.sections[sectionId]` — each of Front / Right / Back / Left has its own background and layers |
| Text, image uploads, colors, positioning | Text (content, font, color), image/logo upload, background color; drag to move, sliders for size and rotation |
| 2D editing + 3D preview, synchronized | Both views read one store and paint through one function (see below) |
| Configuration stored as structured data | `Config` JSON (`core/types.ts`) |
| Reusable architecture | Products are declarative `ProductDef` objects; engine code is product-agnostic |
| Responsive and optimized | Mobile layout via CSS breakpoint, render-on-demand, DPR cap, disposal, debounced pricing |
| Embeddable via iframe | No framework-specific host assumptions; `postMessage` bridge for add-to-cart |
| Shopify integration (mock) | `services/shopify.ts` builds a `/cart/add.js` payload; adapter is swappable |
| Dynamic pricing via API/service | `services/pricing.ts` — interface + mock + HTTP implementation |
| Configuration PDF | `services/pdf.ts` — selections, price breakdown, previews, artwork, machine-readable config |

## Architecture

```
src/
├── core/
│   ├── types.ts        Config, ProductDef, Quote — the data contracts
│   └── store.ts        Single external store (useSyncExternalStore) + actions
├── products/
│   └── canopy.ts       ProductDef for this tent (options, models, sections, UV regions)
├── render/
│   ├── draw.ts         drawSection / paintAtlas — the ONE 2D painter
│   └── Viewer3D.tsx    Three.js scene, GLB loading, texture + tint updates
├── services/
│   ├── pricing.ts      PricingService interface, Mock + Http implementations
│   ├── shopify.ts      Cart payload builder + CartAdapter (postMessage / Ajax)
│   └── pdf.ts          Production summary PDF (jsPDF)
├── ui/
│   ├── App.tsx         Composition root: wires services to UI
│   ├── Panel.tsx       Options, section picker, layer controls
│   └── Editor2D.tsx    2D canvas editor (drag to position)
├── main.tsx
└── styles.css
public/models/          The three supplied GLBs (10x10, 13x13, 16x16)
```

Dependency direction: `ui → core/render/services → core`. Services never import UI; components never contain prices or Shopify logic.

## Key technical decisions

### 1. Configuration as data (`Config`)
Everything the customer chooses lives in one serializable object. This same JSON is priced, rendered, sent to Shopify and embedded in the PDF, so there is one source of truth and an order can be reproduced later.

```json
{
  "schema": 1,
  "productId": "canopy-10x10",
  "options": { "size": "10x10", "frame": "black" },
  "sections": {
    "front": {
      "bg": "#ffffff",
      "layers": [
        { "id": "…", "kind": "text", "text": "ACME Corp", "font": "Impact",
          "color": "#111111", "x": 0.5, "y": 0.3, "scale": 1.2, "rotation": 0 },
        { "id": "…", "kind": "image", "fileName": "logo.png", "src": "data:image/png;base64,…",
          "x": 0.5, "y": 0.65, "scale": 1, "rotation": 0 }
      ]
    },
    "right": { "bg": "#ffffff", "layers": [] }
  }
}
```

Layer coordinates are **normalized (0–1) per section**, so the design is resolution-independent and survives size changes and different texture resolutions. `schema` allows future migrations.

### 2. 2D ↔ 3D synchronization
- The **2D editor** and the **3D texture** both call `drawSection()` from `render/draw.ts`.
- Editing (drag, text, color, sliders) updates the store.
- The 3D viewer repaints one atlas canvas (`paintAtlas`), sets `texture.needsUpdate`, and requests a render.
- There is no second copy of the design state and no "sync" code path to drift; the two views are projections of the same data. Images that finish loading trigger a repaint via the store.

### 3. Reusability (`ProductDef`)
A product declares its options (and which one selects the 3D model), its printable sections with their UV regions in the texture atlas, the GLB material that receives the print (`fabric_Mat`), and an optional tinted material (`Metal_mat` for frame finish). Adding another product means adding a `ProductDef` and models — no changes to the store, renderer, pricing interface, Shopify adapter or PDF generator.

### 4. Pricing through a service, not the UI
`PricingService.quote(config) → Quote` is the only way the UI gets prices.
- `MockPricingService` simulates latency and applies rules: size base price, frame finish surcharge, per-printed-section fee, per-image and per-text fees (dynamic customization costs).
- `HttpPricingService` POSTs the same `Config` to `${baseUrl}/quote` — switching to a real API is a one-line change in `App.tsx`.
- Quotes are debounced (300 ms) and race-guarded so stale responses never overwrite newer ones, and the price is **re-requested at add-to-cart** so the cart never uses a stale quote.

### 5. Shopify integration approach
- Each size maps to a Shopify **variant** (`shopifyVariantId`, placeholders here).
- `buildCartPayload()` produces an Ajax Cart API (`/cart/add.js`) payload. The configuration, quote total, quote lines, quote timestamp and PDF reference travel as **line-item properties**. Keys prefixed with `_` are hidden from the customer but stored on the order.
- `CartAdapter` is an interface:
  - `PostMessageCartAdapter` (default): when embedded in an iframe, posts `{ type: 'configurator:add-to-cart', payload }` to the parent page.
  - `AjaxCartAdapter`: calls `/cart/add.js` directly for same-origin use.
- **Pricing caveat:** Shopify does not accept a client-supplied price. In production the quote must be applied server-side (Cart Transform Function, Draft Order, or generated per-quote variants), and the backend should re-validate the `_config` against the pricing API using the stored `_quote_*` properties. The mock demonstrates the data flow; it does not charge custom prices.

### 6. Configuration PDF
`buildProductionPdf()` produces: order reference and schema version, all selections, the price breakdown, a 3D preview captured from the viewer, per-section artwork thumbnails with each layer's type/content/position/scale/rotation, and the machine-readable config JSON (image data omitted). In production the generated blob would be uploaded to storage and its URL passed as `_production_pdf` so it can be attached to the Shopify order.

### 7. Performance
- Render-on-demand: no continuous animation loop; frames render on controls change, resize or design edits.
- Pixel ratio capped at 2, anisotropic filtering, damping handled only while moving.
- Model reloaded only when the model-driving option (size) changes; geometries, materials, textures and the renderer are disposed on unmount.
- Pricing requests debounced; hidden-property payload reuses the same data.

## Embedding in another website

```html
<iframe src="https://YOUR-DEPLOYED-URL" title="Canopy configurator"
        style="width:100%;height:720px;border:0" allow="fullscreen"></iframe>

<script>
  // Host page (e.g. Shopify theme) receives the cart payload and performs the real add-to-cart
  window.addEventListener('message', async (e) => {
    if (e.data?.type !== 'configurator:add-to-cart') return;
    await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(e.data.payload),
    });
    window.location.href = '/cart';
  });
</script>
```

In production, check `e.origin` on the host and set an explicit `targetOrigin` in `PostMessageCartAdapter` instead of `'*'`.

## Connecting real services later

| Mock | Replace with | Change |
|---|---|---|
| `MockPricingService` | `HttpPricingService('https://api.example.com')` | One line in `ui/App.tsx` |
| `PostMessageCartAdapter` | `AjaxCartAdapter` or a custom adapter | One line in `ui/App.tsx` |
| `pending-upload://…` PDF reference | Upload blob to storage, pass the real URL | `add()` in `ui/App.tsx` |
| Data-URL images in `Config` | Upload to CDN, store URL in `src` | Upload handler in `ui/Panel.tsx` |
| Placeholder variant IDs | Real Shopify variant IDs | `products/canopy.ts` |

## Known limitations

- **Not built or run by the author** (no npm network access in the authoring environment). Run `npm run build` first; minor type fixes may be needed.
- **UV layout not verified.** The GLBs contain `fabric_Mat`, `Inner_fabric` and `Metal_mat`, but the UV layout of the fabric mesh was not inspected. Sections are mapped to a 2×2 atlas in `products/canopy.ts`; artwork may be misplaced or mirrored until the `uv` rectangles are adjusted to the real layout.
- **Model-to-size mapping is assumed:** `Tent_5_5` → 10×10, `Tent 6.5_6.5` → 13×13, `Tent_8_8` → 16×16. Verify against the reference product.
- The reference site could not be fetched, so visual parity was not compared.
- Pricing rules and Shopify variant IDs are mock values.
- Not implemented: selecting a section by clicking the 3D model, undo/redo, server-side image upload, automated tests, live-demo hosting.

## Tech stack

React 18 · TypeScript (strict) · Vite · Three.js (GLTFLoader, OrbitControls, RoomEnvironment) · jsPDF