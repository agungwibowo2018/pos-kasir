"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ArrowDownRight,
  Banknote,
  Receipt,
  TrendingUp,
  Wallet,
  AlertTriangle,
} from "lucide-react";
import { rp, num, clockTime } from "@/lib/format";

type Stats = {
  today: {
    revenue: number;
    transactions: number;
    items: number;
    cash: number;
    average: number;
  };
  hourly: Array<{ hour: number; n: number; revenue: number }>;
  byMethod: Array<{ method: string; n: number; revenue: number }>;
  topProducts: Array<{ name: string; qty: number; revenue: number }>;
  lowStock: Array<{ id: number; name: string; stock: number; unit: string; price: number }>;
  recent: Array<{
    id: number | string;
    receiptNo: string;
    method: string;
    promo?: string | null;
    total: number;
    itemCount: number;
    createdAt: string;
    items?: Array<{ name: string; qty: number; price: number }>;
  }>;
};

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export default function LaporanView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [openSale, setOpenSale] = useState<number | string | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-surface p-6">
        <p className="text-body-lg text-on-surface-variant">
          Laporan tidak dapat dimuat — periksa koneksi server.
        </p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex-1 overflow-y-auto bg-surface p-space-md">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-surface-container-low border border-outline-variant animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-surface-container-low border border-outline-variant animate-pulse" />
      </div>
    );
  }

  const maxHour = Math.max(1, ...stats.hourly.map((h) => h.n));
  const hourMap = new Map(stats.hourly.map((h) => [h.hour, h]));
  const maxMethod = Math.max(1, ...stats.byMethod.map((m) => m.revenue));
  const today = new Date();

  return (
    <div className="flex-1 overflow-y-auto thin-scroll bg-surface p-space-md pb-24 lg:pb-6">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-space-md">
        <div>
          <h1 className="text-headline-lg text-on-surface font-semibold">Laporan Penjualan</h1>
          <p className="text-body-md text-on-surface-variant">
            {today.toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-md flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-dot" />
          Diperbarui langsung dari server
        </span>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-space-md">
        <Kpi
          icon={<TrendingUp size={16} />}
          label="Omzet hari ini"
          value={rp(stats.today.revenue)}
          accent
        />
        <Kpi
          icon={<Receipt size={16} />}
          label="Transaksi"
          value={String(stats.today.transactions)}
        />
        <Kpi
          icon={<Wallet size={16} />}
          label="Rata-rata belanja"
          value={rp(stats.today.average)}
        />
        <Kpi
          icon={<Banknote size={16} />}
          label="Pembayaran tunai"
          value={rp(stats.today.cash)}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 mb-3">
        {/* Hourly chart */}
        <div className="xl:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-headline-sm text-on-surface">Transaksi per jam</h2>
            <span className="text-body-sm text-outline tnum">
              puncak {maxHour} transaksi/jam
            </span>
          </div>
          <div className="flex items-end gap-1.5 sm:gap-2 h-44">
            {HOURS.map((h) => {
              const data = hourMap.get(h);
              const n = data?.n ?? 0;
              const height = n === 0 ? 3 : Math.max(8, (n / maxHour) * 100);
              return (
                <div key={h} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                  <span className="text-label-sm text-on-surface-variant tnum">{n || ""}</span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        n > 0 ? "bg-primary-container hover:bg-primary" : "bg-surface-container-high"
                      }`}
                      style={{ height: `${height}%` }}
                      title={`${h}:00 — ${n} transaksi, ${rp(data?.revenue ?? 0)}`}
                    />
                  </div>
                  <span className="text-label-sm text-outline">{h}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment methods */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md">
          <h2 className="text-headline-sm text-on-surface mb-4">Metode pembayaran</h2>
          {stats.byMethod.length === 0 ? (
            <p className="text-body-md text-outline">Belum ada transaksi hari ini.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.byMethod.map((m) => (
                <div key={m.method}>
                  <div className="flex justify-between text-body-md mb-1">
                    <span className="text-on-surface-variant">{m.method}</span>
                    <span className="tnum text-on-surface font-semibold">{num(m.revenue)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-secondary-container transition-all duration-500"
                      style={{ width: `${Math.max(4, (m.revenue / maxMethod) * 100)}%` }}
                    />
                  </div>
                  <p className="text-label-sm text-outline mt-0.5 tnum">{m.n} transaksi</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        {/* Recent receipts */}
        <div className="xl:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <h2 className="text-headline-sm text-on-surface p-space-md pb-0">
            Transaksi terakhir
          </h2>
          <div className="mt-3 overflow-x-auto thin-scroll">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="bg-surface-container-low border-y border-outline-variant">
                  <th className="px-4 py-2 text-label-md text-on-surface-variant">No. struk</th>
                  <th className="px-4 py-2 text-label-md text-on-surface-variant">Jam</th>
                  <th className="px-4 py-2 text-label-md text-on-surface-variant">Item</th>
                  <th className="px-4 py-2 text-label-md text-on-surface-variant">Metode</th>
                  <th className="px-4 py-2 text-label-md text-on-surface-variant text-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recent.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-body-md text-outline">
                      Belum ada transaksi tersimpan.
                    </td>
                  </tr>
                )}
                {stats.recent.map((s) => (
                  <Fragment key={s.id}>
                    <tr
                      onClick={() => setOpenSale(openSale === s.id ? null : s.id)}
                      className="border-b border-outline-variant hover:bg-surface-container-low/70 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-2.5 text-body-sm text-on-surface font-mono">
                        {s.receiptNo}
                      </td>
                      <td className="px-4 py-2.5 text-body-sm text-on-surface-variant tnum">
                        {clockTime(s.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-body-sm text-on-surface-variant tnum">
                        {s.itemCount}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-label-md text-on-surface-variant">
                          {s.method}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-label-lg text-primary font-bold tnum text-right">
                        {num(s.total)}
                      </td>
                    </tr>
                    {openSale === s.id && s.items && (
                      <tr className="bg-surface-container-low/60">
                        <td colSpan={5} className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            {s.items.map((it, i) => (
                              <div
                                key={i}
                                className="flex justify-between text-body-sm text-on-surface-variant"
                              >
                                <span>
                                  {it.name} × {it.qty}
                                </span>
                                <span className="tnum">{num(it.price * it.qty)}</span>
                              </div>
                            ))}
                            {s.promo && (
                              <span className="text-label-md text-secondary">{s.promo}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {/* Top products */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md">
            <h2 className="text-headline-sm text-on-surface mb-3">Terlaris 7 hari</h2>
            {stats.topProducts.length === 0 ? (
              <p className="text-body-sm text-outline">Belum ada data.</p>
            ) : (
              <ol className="flex flex-col gap-2.5">
                {stats.topProducts.map((p, i) => (
                  <li key={p.name} className="flex items-center gap-2.5">
                    <span className="w-5 text-label-md text-outline tnum shrink-0">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-body-sm text-on-surface truncate">{p.name}</p>
                      <div className="h-1.5 rounded-full bg-surface-container-high mt-1 overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{
                            width: `${Math.max(
                              6,
                              (p.revenue / Math.max(1, stats.topProducts[0].revenue)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-label-md text-on-surface-variant tnum shrink-0">
                      {p.qty}x
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Low stock */}
          <div className="bg-error-container border border-outline-variant rounded-xl p-space-md">
            <h2 className="text-headline-sm text-on-error-container flex items-center gap-1.5 mb-3">
              <AlertTriangle size={16} /> Stok menipis
            </h2>
            {stats.lowStock.length === 0 ? (
              <p className="text-body-sm text-on-error-container/80">
                Semua stok aman di atas batas minimum.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {stats.lowStock.slice(0, 6).map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between items-center text-body-sm text-on-error-container"
                  >
                    <span className="truncate pr-2">{p.name}</span>
                    <span className="tnum font-semibold shrink-0">
                      {p.stock} {p.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {stats.today.transactions === 0 && (
        <div className="mt-3 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant text-body-sm text-on-surface-variant">
          <ArrowDownRight size={16} className="text-outline" />
          Belum ada penjualan hari ini — buka menu Kasir dan mulai transaksi pertama.
        </div>
      )}
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`border rounded-xl p-space-md ${
        accent ? "bg-primary-container border-primary text-on-primary-container" : "bg-surface-container-lowest border-outline-variant"
      }`}
    >
      <p
        className={`text-label-md flex items-center gap-1.5 ${
          accent ? "text-on-primary-container/85" : "text-on-surface-variant"
        }`}
      >
        {icon} {label}
      </p>
      <p
        className={`tnum font-bold mt-1 ${accent ? "text-headline-lg" : "text-headline-md text-on-surface"} ${
          accent ? "text-on-primary-container" : "text-primary"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
