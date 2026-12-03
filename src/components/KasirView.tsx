"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, ShoppingCart, AlertTriangle } from "lucide-react";
import CartPanel from "@/components/CartPanel";
import PaymentSheet from "@/components/PaymentSheet";
import ReceiptPanel from "@/components/ReceiptPanel";
import { CATEGORIES, type PaymentMethod, type Promo } from "@/lib/catalog";
import { num, rp } from "@/lib/format";
import { readQueue, writeQueue } from "@/components/AppShell";
import type { CartItem, Product, SaleRecord, StoreSettings } from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

const CART_KEY = "tokopos.cart";

function loadCart(): CartItem[] | null {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function makeReceiptNo() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `TOKO/${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(
    d.getDate()
  )}/${p(d.getHours())}${p(d.getMinutes())}`;
}

export default function KasirView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("Semua");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [promo, setPromo] = useState<Promo | null>(null);
  const [promoOpen, setPromoOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("Tunai");
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState<{ sale: SaleRecord; offline: boolean } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const searchRef = useRef<HTMLInputElement>(null);
  const seeded = useRef(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      setProducts(data.products ?? []);
      window.dispatchEvent(new CustomEvent("tokopos:status", { detail: true }));
    } catch {
      window.dispatchEvent(new CustomEvent("tokopos:status", { detail: false }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.settings && setSettings({ ...DEFAULT_SETTINGS, ...d.settings }))
      .catch(() => {});

    const saved = loadCart();
    if (saved) setCart(saved);
    return () => {};
  }, []);

  // Seed the demo basket once products arrive, so the first screen matches the spec
  useEffect(() => {
    if (seeded.current || products.length === 0) return;
    if (loadCart()) {
      seeded.current = true;
      return;
    }
    const find = (name: string) => products.find((p) => p.name === name);
    const picks: Array<[string, number]> = [
      ["Minyak Goreng Bimoli 2L", 1],
      ["Aqua Botol 600ml", 2],
      ["Beng Beng Chocolate 20g", 3],
    ];
    const initial: CartItem[] = [];
    for (const [name, qty] of picks) {
      const p = find(name);
      if (p)
        initial.push({
          productId: p.id,
          name: p.name,
          price: p.price,
          qty,
          stock: p.stock,
          image: p.image,
          unit: p.unit,
        });
    }
    seeded.current = true;
    if (initial.length > 0) setCart(initial);
  }, [products]);

  useEffect(() => {
    if (seeded.current) writeQueueCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  function writeQueueCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }

  // Keep cart snapshots aligned with the live catalog (price + stock ticks down after sales)
  useEffect(() => {
    if (products.length === 0) return;
    setCart((prev) => {
      let changed = false;
      const next = prev.map((c) => {
        const p = products.find((x) => x.id === c.productId);
        if (p && (p.stock !== c.stock || p.price !== c.price)) {
          changed = true;
          return { ...c, stock: p.stock, price: p.price };
        }
        return c;
      });
      return changed ? next : prev;
    });
  }, [products]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  // --- Keyboard shortcuts: F3 search, F9 pay, Esc close ---
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F3") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      } else if (e.key === "F9") {
        e.preventDefault();
        if (cart.length > 0 && !receipt) setPayOpen(true);
      } else if (e.key === "Escape") {
        if (receipt) return;
        if (payOpen) setPayOpen(false);
        else if (promoOpen) setPromoOpen(false);
        else if (cartOpen) setCartOpen(false);
        else if (query) setQuery("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cart.length, payOpen, promoOpen, cartOpen, query, receipt]);

  useEffect(() => {
    const onSynced = () => loadProducts();
    window.addEventListener("tokopos:synced", onSynced);
    return () => window.removeEventListener("tokopos:synced", onSynced);
  }, [loadProducts]);

  const addToCart = (p: Product) => {
    if (p.stock <= 0) {
      showToast(`${p.name} habis stok`);
      return;
    }
    setCart((prev) => {
      const found = prev.find((c) => c.productId === p.id);
      if (found) {
        if (found.qty >= p.stock) {
          showToast(`Stok ${p.name} tinggal ${p.stock} ${p.unit}`);
          return prev;
        }
        return prev.map((c) => (c.productId === p.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          price: p.price,
          qty: 1,
          stock: p.stock,
          image: p.image,
          unit: p.unit,
        },
      ];
    });
  };

  const changeQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev.flatMap((c) => {
        if (c.productId !== productId) return [c];
        const next = c.qty + delta;
        if (next <= 0) return [];
        if (next > c.stock) {
          showToast(`Stok ${c.name} tinggal ${c.stock} ${c.unit}`);
          return [c];
        }
        return [{ ...c, qty: next }];
      })
    );
  };

  const removeItem = (productId: number) =>
    setCart((prev) => prev.filter((c) => c.productId !== productId));

  const clearCart = () => {
    setCart([]);
    setPromo(null);
    showToast("Keranjang dikosongkan");
  };

  const taxRate = Number(settings.taxRate) || 0;
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const discount = promo
    ? promo.kind === "percent"
      ? Math.min(subtotal, Math.round((subtotal * promo.value) / 100))
      : Math.min(subtotal, promo.value)
    : 0;
  const tax = Math.round(((subtotal - discount) * taxRate) / 100);
  const total = subtotal - discount + tax;
  const itemCount = cart.reduce((s, c) => s + c.qty, 0);

  const confirmPayment = async (paid: number) => {
    const payload = {
      receiptNo: makeReceiptNo(),
      cashier: settings.cashier,
      method,
      promo: promo?.label ?? null,
      subtotal,
      discount,
      tax,
      total,
      paid,
      change: Math.max(0, paid - total),
      itemCount,
      items: cart.map((c) => ({
        productId: c.productId,
        name: c.name,
        price: c.price,
        qty: c.qty,
      })),
    };

    const localSale: SaleRecord = {
      id: `local-${Date.now()}`,
      ...payload,
      status: "queued",
      createdAt: new Date().toISOString(),
      items: payload.items.map((i) => ({ ...i, lineTotal: i.price * i.qty })),
    };

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("server error");
      const data = await res.json();
      setProducts(data.products ?? []);
      setPayOpen(false);
      setCartOpen(false);
      setReceipt({ sale: data.sale as SaleRecord, offline: false });
      window.dispatchEvent(new CustomEvent("tokopos:status", { detail: true }));
    } catch {
      // Offline mode: queue locally, tick stock down optimistically
      const queue = readQueue();
      queue.push(payload);
      writeQueue(queue);
      setProducts((prev) =>
        prev.map((p) => {
          const line = cart.find((c) => c.productId === p.id);
          return line ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
        })
      );
      setCart((prev) =>
        prev.map((c) => ({ ...c, stock: Math.max(0, c.stock - c.qty) }))
      );
      setPayOpen(false);
      setCartOpen(false);
      setReceipt({ sale: localSale, offline: true });
      window.dispatchEvent(new CustomEvent("tokopos:status", { detail: false }));
    }
  };

  const closeReceipt = () => {
    setReceipt(null);
    setCart([]);
    setPromo(null);
    setPromoOpen(false);
    searchRef.current?.focus();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === "Semua" || p.category === category;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.barcode ?? "").includes(q);
      return matchCat && matchQ;
    });
  }, [products, query, category]);

  const minStock = Number(settings.minStock) || 10;

  const catalog = (
    <section className="flex-1 flex flex-col p-space-md gap-space-md overflow-y-auto bg-surface thin-scroll min-w-0">
      {/* Search & Barcode Input */}
      <div className="relative shrink-0">
        <span className="absolute inset-y-0 left-0 flex items-center pl-space-md pointer-events-none text-outline">
          <Search size={18} />
        </span>
        <input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-11 pr-16 py-3 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-md placeholder:text-outline"
          placeholder="Cari nama produk atau scan barcode (F3)..."
          type="text"
          aria-label="Cari produk"
        />
        <span className="absolute inset-y-0 right-0 flex items-center pr-space-md pointer-events-none text-outline">
          <kbd className="px-2 py-1 bg-surface-container-high rounded text-label-sm">F3</kbd>
        </span>
      </div>

      {/* Filter Kategori */}
      <div className="flex gap-space-sm overflow-x-auto pb-space-xs shrink-0 thin-scroll">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-space-md py-space-sm rounded-full text-label-md whitespace-nowrap transition-all ${
              category === c
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Grid Katalog Produk */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-space-md">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-xl bg-surface-container-low border border-outline-variant animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Search size={30} className="text-outline" />
          <p className="text-label-lg font-semibold text-on-surface-variant">
            Tidak ada produk yang cocok
          </p>
          <p className="text-body-sm text-outline">
            Coba kata kunci lain, atau pilih kategori “Semua”.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-space-md pb-24 lg:pb-6">
          {filtered.map((p) => {
            const inCart = cart.find((c) => c.productId === p.id)?.qty ?? 0;
            const low = p.stock <= minStock;
            return (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={p.stock <= 0}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-space-sm flex flex-col justify-between hover:border-primary cursor-pointer transition-all shadow-sm group text-left disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.985]"
              >
                <div className="w-full">
                  <div className="w-full h-32 rounded-lg bg-surface-container-low overflow-hidden mb-space-sm flex items-center justify-center relative">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <span className="text-label-md text-outline">Tanpa foto</span>
                    )}
                    {p.stock <= 0 && (
                      <span className="absolute inset-0 bg-surface-container-highest/80 flex items-center justify-center text-label-lg font-semibold text-error">
                        HABIS
                      </span>
                    )}
                    {inCart > 0 && (
                      <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-primary text-on-primary text-label-md tnum shadow">
                        {inCart} di keranjang
                      </span>
                    )}
                  </div>
                  <h3 className="text-label-lg text-on-surface line-clamp-2 leading-5">
                    {p.name}
                  </h3>
                </div>
                <div className="mt-space-sm w-full">
                  <div className="flex justify-between items-center mb-1 gap-1">
                    <span className="text-headline-sm text-primary font-bold tnum">
                      {num(p.price)}
                    </span>
                    <span className="text-label-sm text-outline uppercase tracking-wide">
                      {p.unit}
                    </span>
                  </div>
                  <span
                    className={`text-body-sm flex items-center gap-1 ${
                      low ? "text-error" : "text-outline"
                    }`}
                  >
                    {low && <AlertTriangle size={12} />}
                    <span key={p.stock} className="tnum animate-tick inline-block">
                      Stok: {p.stock}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );

  const cartPanel = (onClose?: () => void) => (
    <CartPanel
      items={cart}
      subtotal={subtotal}
      discount={discount}
      tax={tax}
      total={total}
      itemCount={itemCount}
      promo={promo}
      promoOpen={promoOpen}
      setPromoOpen={setPromoOpen}
      onPickPromo={(p) => {
        setPromo(p);
        setPromoOpen(false);
        if (p) showToast(`Promo aktif: ${p.label}`);
      }}
      method={method}
      setMethod={setMethod}
      onQty={changeQty}
      onRemove={removeItem}
      onClear={clearCart}
      onPay={() => setPayOpen(true)}
      onClose={onClose}
    />
  );

  return (
    <div className="flex-1 flex overflow-hidden relative min-h-0">
      {catalog}

      {/* Desktop cart rail */}
      <aside className="hidden lg:flex h-full shadow-lg">{cartPanel()}</aside>

      {/* Mobile cart drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-40 transition-transform duration-200 ${
          cartOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        <div
          className={`absolute inset-0 bg-on-surface/40 transition-opacity ${
            cartOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setCartOpen(false)}
        />
        <div className="absolute right-0 top-0 bottom-0 w-full max-w-[420px] shadow-2xl">
          {cartPanel(() => setCartOpen(false))}
        </div>
      </div>

      {/* Mobile cart bar */}
      <button
        onClick={() => setCartOpen(true)}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-between px-4 py-3 bg-primary text-on-primary shadow-[0_-6px_18px_rgba(0,0,0,0.15)]"
      >
        <span className="flex items-center gap-2 text-label-lg font-semibold">
          <ShoppingCart size={18} /> Keranjang ({itemCount})
        </span>
        <span className="tnum text-headline-sm font-bold">{rp(total)}</span>
      </button>

      <PaymentSheet
        open={payOpen}
        total={total}
        itemCount={itemCount}
        method={method}
        setMethod={setMethod}
        onCancel={() => setPayOpen(false)}
        onConfirm={confirmPayment}
      />

      {receipt && (
        <ReceiptPanel
          sale={receipt.sale}
          offline={receipt.offline}
          storeAddress={settings.storeAddress}
          footer={settings.receiptFooter}
          onClose={closeReceipt}
        />
      )}

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-sheet-up">
          <div className="px-4 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface text-label-lg shadow-xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
