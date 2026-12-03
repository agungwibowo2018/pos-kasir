"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, QrCode, ArrowLeft } from "lucide-react";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/catalog";
import { num, rp } from "@/lib/format";

type Props = {
  open: boolean;
  total: number;
  itemCount: number;
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
  onCancel: () => void;
  onConfirm: (paid: number) => void;
};

const QUICK = [50000, 100000, 150000, 200000];

export default function PaymentSheet({
  open,
  total,
  itemCount,
  method,
  setMethod,
  onCancel,
  onConfirm,
}: Props) {
  const [tendered, setTendered] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isCash = method === "Tunai";

  useEffect(() => {
    if (open) {
      setTendered("");
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open, method]);

  const tenderedNum = Number(tendered.replace(/\D/g, "")) || 0;
  const effectivePaid = isCash ? Math.max(tenderedNum, total) : total;
  const change = Math.max(0, effectivePaid - total);
  const sufficient = !isCash || tenderedNum >= total;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-on-surface/45 animate-fade-in">
      <div className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-2xl sm:rounded-xl border border-outline-variant shadow-2xl animate-sheet-up overflow-hidden max-h-full overflow-y-auto thin-scroll">
        <div className="flex items-center justify-between px-space-md py-3 border-b border-outline-variant bg-surface-container-low">
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 text-label-lg text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeft size={16} /> Batal
          </button>
          <h2 className="text-headline-sm text-on-surface">Pembayaran</h2>
          <span className="text-label-md text-outline tnum">{itemCount} item</span>
        </div>

        <div className="p-space-md flex flex-col gap-space-md">
          {/* Total tagihan */}
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex items-baseline justify-between">
            <div>
              <p className="text-label-md text-on-surface-variant">Total tagihan</p>
              <p className="text-body-sm text-outline mt-0.5">
                {isCash ? "Tunai" : method} • {itemCount} item
              </p>
            </div>
            <p className="tnum text-headline-xl text-primary font-bold">{rp(total)}</p>
          </div>

          {/* Metode */}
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

          {isCash ? (
            <>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-3 flex items-center text-outline pointer-events-none">
                    <Banknote size={16} />
                  </span>
                  <input
                    ref={inputRef}
                    inputMode="numeric"
                    value={tendered ? num(tenderedNum) : ""}
                    onChange={(e) => setTendered(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && sufficient) onConfirm(effectivePaid);
                    }}
                    placeholder="Uang diterima"
                    className="w-full pl-9 pr-3 py-3 bg-surface-container-low border border-outline-variant rounded-xl focus:outline-none focus:border-primary text-on-surface text-body-lg tnum"
                  />
                </div>
                <button
                  onClick={() => setTendered(String(total))}
                  className="px-4 py-3 rounded-xl bg-primary-container text-on-primary-container text-label-lg font-semibold hover:bg-primary transition-colors"
                >
                  Uang Pas
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    onClick={() => setTendered(String(q))}
                    className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors tnum"
                  >
                    {num(q)}
                  </button>
                ))}
              </div>

              <div className="flex justify-between items-center bg-surface-container-low rounded-xl border border-outline-variant px-4 py-3">
                <span className="text-label-lg text-on-surface-variant">Kembalian</span>
                <span
                  className={`tnum text-headline-lg font-bold ${
                    sufficient ? "text-primary" : "text-error"
                  }`}
                >
                  {sufficient ? rp(change) : `Kurang ${rp(total - tenderedNum)}`}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 bg-surface-container-low rounded-xl border border-outline-variant px-4 py-3">
              <QrCode size={22} className="text-primary shrink-0" />
              <div>
                <p className="text-label-lg text-on-surface font-semibold">
                  {method} — konfirmasi otomatis
                </p>
                <p className="text-body-sm text-on-surface-variant">
                  Nominal {rp(total)} akan ditandai lunas setelah konfirmasi.
                </p>
              </div>
            </div>
          )}

          <button
            onClick={() => onConfirm(effectivePaid)}
            disabled={!sufficient}
            className="w-full py-4 bg-primary text-on-primary rounded-xl text-headline-md flex items-center justify-center gap-space-sm shadow-md hover:bg-primary-container transition-all disabled:opacity-40 active:translate-y-px"
          >
            Konfirmasi &amp; Cetak Struk
            <span className="tnum">— {rp(total)}</span>
          </button>
          <p className="text-label-md text-outline text-center">
            Enter untuk konfirmasi • Esc untuk batal
          </p>
        </div>
      </div>
    </div>
  );
}
