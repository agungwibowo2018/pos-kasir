"use client";

import { Tag, X, Trash2, ShoppingCart } from "lucide-react";
import { PAYMENT_METHODS, PROMOS, type PaymentMethod, type Promo } from "@/lib/catalog";
import { num, rp } from "@/lib/format";
import type { CartItem } from "@/lib/types";

type Props = {
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  itemCount: number;
  promo: Promo | null;
  promoOpen: boolean;
  setPromoOpen: (v: boolean) => void;
  onPickPromo: (p: Promo | null) => void;
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
  onQty: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
  onClear: () => void;
  onPay: () => void;
  onClose?: () => void;
};

export default function CartPanel({
  items,
  subtotal,
  discount,
  tax,
  total,
  itemCount,
  promo,
  promoOpen,
  setPromoOpen,
  onPickPromo,
  method,
  setMethod,
  onQty,
  onRemove,
  onClear,
  onPay,
  onClose,
}: Props) {
  return (
    <div className="flex flex-col h-full bg-surface-container-lowest border-l border-outline-variant w-full lg:w-[420px] shrink-0">
      {/* Cart Header */}
      <div className="p-space-md border-b border-outline-variant flex justify-between items-center bg-surface-container-low shrink-0">
        <div className="flex items-center gap-space-sm min-w-0">
          <span className="text-primary shrink-0">
            <ShoppingCart size={18} strokeWidth={2} />
          </span>
          <h2 className="text-headline-sm text-on-surface truncate">Keranjang Aktif</h2>
          <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-label-md tnum shrink-0">
            {itemCount}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onClear}
            disabled={items.length === 0}
            className="text-error flex items-center gap-1 text-label-md hover:opacity-80 disabled:opacity-40"
          >
            <Trash2 size={14} /> Kosongkan
          </button>
          {onClose && (
            <button onClick={onClose} className="text-outline hover:text-on-surface lg:hidden">
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-space-md flex flex-col gap-space-md thin-scroll min-h-0">
        {items.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-10">
            <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-outline">
              <Tag size={24} strokeWidth={1.6} />
            </div>
            <p className="text-label-lg text-on-surface-variant font-semibold">
              Keranjang masih kosong
            </p>
            <p className="text-body-sm text-outline max-w-[240px]">
              Klik produk di katalog atau tekan F3 untuk mencari / memindai barcode.
            </p>
          </div>
        )}

        {items.map((item) => (
          <div
            key={item.productId}
            className="animate-row-in flex flex-col gap-space-xs p-space-sm bg-surface-container-low rounded-xl border border-outline-variant"
          >
            <div className="flex justify-between items-start gap-2">
              <span className="text-label-lg text-on-surface font-semibold leading-5">
                {item.name}
              </span>
              <button
                onClick={() => onRemove(item.productId)}
                className="text-outline hover:text-error shrink-0"
                aria-label={`Hapus ${item.name}`}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex justify-between items-center gap-2 mt-1">
              <span className="text-body-sm text-on-surface-variant tnum">
                {num(item.price)} × {item.qty}
              </span>
              <div className="flex items-center gap-space-sm">
                <div className="flex items-center bg-surface-container-highest rounded-lg overflow-hidden border border-outline-variant">
                  <button
                    onClick={() => onQty(item.productId, -1)}
                    className="px-2 py-1 text-on-surface hover:bg-surface-variant transition-colors w-7"
                    aria-label="Kurangi"
                  >
                    −
                  </button>
                  <span className="px-2 font-label-md text-on-surface tnum text-center min-w-7">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => onQty(item.productId, 1)}
                    disabled={item.qty >= item.stock}
                    className="px-2 py-1 text-on-surface hover:bg-surface-variant transition-colors w-7 disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="Tambah"
                  >
                    +
                  </button>
                </div>
                <span className="text-headline-sm text-primary font-bold tnum w-24 text-right">
                  {num(item.price * item.qty)}
                </span>
              </div>
            </div>
            {item.qty >= item.stock && (
              <span className="text-label-md text-secondary">Stok maksimum tercapai</span>
            )}
          </div>
        ))}
      </div>

      {/* Promo & Summary Section — anchored like a printer tray */}
      <div className="p-space-md border-t border-outline-variant bg-surface-container-lowest flex flex-col gap-space-md shrink-0">
        <div className="relative">
          {promoOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setPromoOpen(false)} />
              <div className="absolute bottom-full left-0 right-0 mb-2 z-20 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl overflow-hidden animate-sheet-up">
                <p className="px-3 py-2 text-label-md text-on-surface-variant bg-surface-container-low border-b border-outline-variant">
                  Pilih promo / voucher
                </p>
                <button
                  onClick={() => onPickPromo(null)}
                  className="w-full text-left px-3 py-2.5 text-label-lg hover:bg-surface-container-high transition-colors"
                >
                  Tanpa promo
                </button>
                {[...PROMOS].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onPickPromo(p)}
                    className={`w-full text-left px-3 py-2.5 text-label-lg hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2 ${
                      promo?.id === p.id ? "text-primary font-semibold" : "text-on-surface"
                    }`}
                  >
                    <span>{p.label}</span>
                    <Tag size={14} className="shrink-0 opacity-60" />
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            onClick={() => setPromoOpen(!promoOpen)}
            className="w-full py-2.5 px-space-md bg-secondary-fixed text-on-secondary-fixed-variant rounded-xl text-label-lg flex items-center justify-center gap-2 hover:opacity-90 transition-all"
          >
            <Tag size={16} strokeWidth={2} />
            {promo ? promo.label : "Tambah Diskon / Voucher Promo"}
          </button>
        </div>

        {/* Rincian Pembayaran — every figure shares one numeric edge */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-on-surface-variant text-body-md">
            <span>Subtotal ({itemCount} item)</span>
            <span className="tnum">{num(subtotal)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant text-body-md">
            <span>Diskon{promo ? " • promo" : ""}</span>
            <span className="tnum text-secondary">− {num(discount)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant text-body-md">
            <span>Pajak / Lainnya</span>
            <span className="tnum">{num(tax)}</span>
          </div>
          <div className="flex justify-between text-on-surface font-headline-lg font-bold pt-2 border-t border-outline-variant items-baseline">
            <span>Total</span>
            <span className="text-primary tnum text-headline-lg">{rp(total)}</span>
          </div>
        </div>

        {/* Metode Pembayaran Selector */}
        <div className="grid grid-cols-5 gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m}
              onClick={() => setMethod(m)}
              className={`py-2 rounded-lg text-label-md text-center transition-colors ${
                method === m
                  ? "bg-primary text-on-primary shadow-sm font-semibold"
                  : "text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <button
          onClick={onPay}
          disabled={items.length === 0}
          className="w-full py-4 bg-primary text-on-primary rounded-xl text-headline-md flex items-center justify-center gap-space-sm shadow-md hover:bg-primary-container transition-all disabled:opacity-40 disabled:cursor-not-allowed active:translate-y-px"
        >
          <span>Bayar (F9)</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <circle cx="12" cy="12" r="2.5" />
            <path d="M6 12h.01M18 12h.01" />
          </svg>
        </button>
      </div>
    </div>
  );
}
