"use client";

import { Printer, WifiOff, RotateCcw } from "lucide-react";
import { num, receiptDate } from "@/lib/format";
import type { StoreSettings } from "@/lib/types";

type Props = {
  sale: {
    receiptNo: string;
    cashier: string;
    method: string;
    promo?: string | null;
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    paid: number;
    change: number;
    itemCount: number;
    createdAt: string;
    items: Array<{ name: string; price: number; qty: number }>;
  };
  offline: boolean;
  storeAddress: string;
  footer: string;
  onClose: () => void;
};

export default function ReceiptPanel({
  sale,
  offline,
  storeAddress,
  footer,
  onClose,
}: Props) {
  const lines = [
    { label: "Subtotal", value: num(sale.subtotal) },
    ...(sale.discount > 0
      ? [{ label: "Diskon", value: `-${num(sale.discount)}` }]
      : []),
    ...(sale.tax > 0 ? [{ label: "Pajak", value: num(sale.tax) }] : []),
    { label: "TOTAL", value: num(sale.total), strong: true },
    { label: sale.method, value: num(sale.paid) },
    ...(sale.change > 0 ? [{ label: "Kembalian", value: num(sale.change) }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/50 animate-fade-in overflow-y-auto">
      <div className="w-full max-w-[360px] animate-sheet-up my-6 print-area">
        <div className="receipt-paper rounded-t-lg shadow-2xl px-6 pt-6 pb-4 font-mono text-on-surface text-[12px] leading-5">
          <div className="text-center animate-print-line" style={{ animationDelay: "0ms" }}>
            <p className="text-[15px] font-bold tracking-widest">TOKO POS</p>
            <p className="text-[11px] text-on-surface-variant">{storeAddress}</p>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {sale.cashier} • {receiptDate(sale.createdAt)}
            </p>
          </div>

          <div className="perf-line my-3 animate-print-line" style={{ animationDelay: "60ms" }} />

          <div className="flex justify-between text-[11px] animate-print-line" style={{ animationDelay: "90ms" }}>
            <span>No. {sale.receiptNo}</span>
            <span>{sale.itemCount} item</span>
          </div>

          <div className="perf-line my-3 animate-print-line" style={{ animationDelay: "120ms" }} />

          <div className="flex flex-col gap-1.5">
            {sale.items.map((item, i) => (
              <div
                key={`${item.name}-${i}`}
                className="animate-print-line flex justify-between gap-2"
                style={{ animationDelay: `${160 + i * 55}ms` }}
              >
                <span className="truncate">{item.name}</span>
                <span className="tnum shrink-0">
                  {item.qty}×{num(item.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="perf-line my-3 animate-print-line" style={{ animationDelay: `${180 + sale.items.length * 55}ms` }} />

          <div className="flex flex-col gap-1">
            {lines.map((l, i) => (
              <div
                key={l.label}
                className={`flex justify-between animate-print-line ${
                  "strong" in l && l.strong ? "font-bold text-[14px]" : ""
                }`}
                style={{ animationDelay: `${220 + (sale.items.length + i) * 55}ms` }}
              >
                <span>{l.label}</span>
                <span className="tnum">{l.value}</span>
              </div>
            ))}
          </div>

          <div className="perf-line my-3" />
          <p
            className="text-[11px] text-on-surface-variant text-center animate-print-line"
            style={{ animationDelay: `${320 + sale.items.length * 55}ms` }}
          >
            {footer}
          </p>
          <p
            className="text-[10px] text-outline text-center mt-1 animate-print-line"
            style={{ animationDelay: `${360 + sale.items.length * 55}ms` }}
          >
            {sale.receiptNo}
          </p>
        </div>
        <div className="receipt-tear -mt-px drop-shadow-[0_6px_6px_rgba(0,0,0,0.18)]" />

        {offline && (
          <div className="mt-4 flex items-start gap-2 px-3 py-2.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed-variant text-label-lg">
            <WifiOff size={15} className="mt-0.5 shrink-0" />
            Server tidak terjangkau — struk disimpan di antrean offline dan akan disinkronkan
            otomatis saat koneksi pulih.
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex-1 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-label-lg text-on-surface flex items-center justify-center gap-2 hover:bg-surface-container-high transition-colors"
          >
            <Printer size={16} /> Cetak
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-primary text-on-primary text-label-lg font-semibold flex items-center justify-center gap-2 hover:bg-primary-container transition-colors"
          >
            <RotateCcw size={16} /> Transaksi Baru
          </button>
        </div>
      </div>
    </div>
  );
}
