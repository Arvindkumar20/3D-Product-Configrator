import { useEffect, useMemo, useState } from "react";
import { canopy as product } from "../products/canopy";
import { useApp } from "../core/store";
import type { Quote } from "../core/types";
import { MockPricingService } from "../services/pricing";
import { PostMessageCartAdapter, buildCartPayload } from "../services/shopify";
import { buildProductionPdf } from "../services/pdf";
import { Viewer3D, capture3D } from "../render/Viewer3D";
import { Editor2D } from "./Editor2D";
import { Panel } from "./Panel";

// Composition root: swap these two lines for real implementations.
const pricing = new MockPricingService(product);
const cart = new PostMessageCartAdapter();

export function App() {
  const { config } = useApp();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<"3d" | "2d">("3d");
  const priceKey = useMemo(
    () => JSON.stringify(config, (k, v) => (k === "src" ? v.length : v)),
    [config],
  );
  useEffect(() => {
    // debounced, race-safe re-quote
    let stale = false;
    const t = setTimeout(
      () =>
        pricing
          .quote(config)
          .then((q) => {
            if (!stale) setQuote(q);
          })
          .catch((e) => setMsg(String(e))),
      300,
    );
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [priceKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const pdfBlob = (q: Quote) =>
    buildProductionPdf(product, config, q, capture3D());
  const download = async () => {
    if (!quote) return;
    const url = URL.createObjectURL(pdfBlob(quote));
    Object.assign(document.createElement("a"), {
      href: url,
      download: "production-summary.pdf",
    }).click();
  };
  const add = async () => {
    if (!quote) return;
    setBusy(true);
    try {
      const fresh = await pricing.quote(config); // re-price at the moment of purchase
      await cart.addToCart(
        buildCartPayload(
          product,
          config,
          fresh,
          "pending-upload://production-summary.pdf",
        ),
      );
      setMsg("Added to cart (mock).");
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app">
      <header>
        <h1>{product.title}</h1>
        <div className="tabs">
          <button
            className={view === "3d" ? "on" : ""}
            onClick={() => setView("3d")}
          >
            3D preview
          </button>
          <button
            className={view === "2d" ? "on" : ""}
            onClick={() => setView("2d")}
          >
            2D editor
          </button>
        </div>
      </header>
      <main>
        <section className="stage">
          <div className={view === "3d" ? "show" : "hide"}>
            <Viewer3D product={product} />
          </div>
          <div className={view === "2d" ? "show ed" : "hide"}>
            <Editor2D />
          </div>
          <div className="mini">{view === "3d" ? <Editor2D /> : null}</div>
        </section>
        <aside>
          <Panel product={product} />
          <div className="price">
            <h4>Price</h4>
            {quote?.lines.map((l) => (
              <div key={l.label} className="row">
                <span>{l.label}</span>
                <span>${l.amount.toFixed(2)}</span>
              </div>
            ))}
            <div className="row total">
              <span>Total</span>
              <span>{quote ? `$${quote.total.toFixed(2)}` : "…"}</span>
            </div>
            <button className="cta" disabled={!quote || busy} onClick={add}>
              Add to cart
            </button>
            <button onClick={download} disabled={!quote}>
              Download production PDF
            </button>
            {msg && <p className="msg">{msg}</p>}
          </div>
        </aside>
      </main>
    </div>
  );
}
