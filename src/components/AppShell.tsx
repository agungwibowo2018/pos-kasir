"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  LogOut,
  Package,
  RefreshCw,
  Settings as SettingsIcon,
  ShoppingCart,
  Store,
  WifiOff,
  Wifi,
  X,
} from "lucide-react";
import { rp } from "@/lib/format";

export type StoreSettings = {
  storeName: string;
  storeTagline: string;
  storeAddress: string;
  cashier: string;
  shift: string;
  taxRate: string;
  minStock: string;
  receiptFooter: string;
};

export const QUEUE_KEY = "tokopos.queue";

export function readQueue(): any[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function writeQueue(items: any[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("tokopos:queue"));
}

const NAV = [
  { href: "/", label: "Kasir", icon: ShoppingCart },
  { href: "/produk", label: "Produk", icon: Package },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/pengaturan", label: "Pengaturan", icon: SettingsIcon },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [shiftStats, setShiftStats] = useState<any>(null);
  const [shiftDone, setShiftDone] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refreshQueue = useCallback(() => {
    if (typeof window === "undefined") return;
    setPending(readQueue().length);
  }, []);

  useEffect(() => {
    refreshQueue();
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.settings && setSettings(d.settings))
      .catch(() => {});

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onQueue = () => refreshQueue();
    const onStatus = (e: Event) => setOnline((e as CustomEvent<boolean>).detail);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("tokopos:queue", onQueue);
    window.addEventListener("tokopos:status", onStatus);
    setOnline(navigator.onLine);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("tokopos:queue", onQueue);
      window.removeEventListener("tokopos:status", onStatus);
    };
  }, [refreshQueue]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const syncQueue = useCallback(async () => {
    const queue = readQueue();
    if (queue.length === 0) return;
    setSyncing(true);
    const failed: any[] = [];
    for (const entry of queue) {
      try {
        const res = await fetch("/api/sales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry),
        });
        if (!res.ok) throw new Error("bad response");
      } catch {
        failed.push(entry);
      }
    }
    writeQueue(failed);
    setPending(failed.length);
    setSyncing(false);
    setOnline(true);
    window.dispatchEvent(new CustomEvent("tokopos:synced"));
    setToast(
      failed.length === 0
        ? `${queue.length} transaksi offline tersinkron ke server.`
        : `${queue.length - failed.length} tersinkron, ${failed.length} masih menunggu.`
    );
  }, []);

  useEffect(() => {
    if (pending > 0 && navigator.onLine) {
      const t = setTimeout(() => void syncQueue(), 1500);
      return () => clearTimeout(t);
    }
  }, [pending, syncQueue]);

  const openShift = async () => {
    setShiftOpen(true);
    setShiftDone(null);
    try {
      const res = await fetch("/api/stats");
      setShiftStats(await res.json());
    } catch {
      setShiftStats(null);
    }
  };

  const initials = (settings?.cashier || "Budi Santoso")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* SideNavBar */}
      <aside className="hidden md:flex w-64 xl:w-64 md:w-[76px] xl:w-64 shrink-0 flex-col justify-between h-screen p-space-md bg-surface-container-low border-r border-outline-variant transition-all duration-200">
        <div className="flex flex-col gap-space-xl">
          <div className="flex items-center gap-space-sm px-space-xs overflow-hidden">
            <span className="text-primary shrink-0">
              <Store size={26} strokeWidth={1.9} />
            </span>
            <div className="hidden xl:block">
              <h1 className="text-headline-sm font-bold text-on-surface whitespace-nowrap">
                {settings?.storeName ?? "TOKO POS"}
              </h1>
              <p className="text-body-sm text-on-surface-variant whitespace-nowrap">
                {settings?.storeTagline ?? "Kasir Utama • Offline Mode"}
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-space-xs">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  className={`flex items-center gap-space-md px-space-md py-space-md rounded-xl transition-all duration-200 group ${
                    active
                      ? "bg-primary-container text-on-primary-container font-bold"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  <Icon size={20} strokeWidth={1.9} className="shrink-0" />
                  <span className="hidden xl:inline text-label-lg">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-space-md border-t border-outline-variant">
          <button
            onClick={openShift}
            title="Tutup Kasir"
            className="w-full flex items-center justify-center gap-space-sm px-space-md py-space-md bg-error-container text-on-error-container rounded-xl text-label-lg hover:opacity-90 transition-all duration-200"
          >
            <LogOut size={18} strokeWidth={2} className="shrink-0" />
            <span className="hidden xl:inline">Tutup Kasir</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        {/* TopAppBar */}
        <header className="flex justify-between items-center w-full px-4 h-16 shrink-0 bg-surface border-b border-outline-variant">
          <div className="flex items-center gap-space-md min-w-0">
            <span className="md:hidden text-primary">
              <Store size={22} strokeWidth={1.9} />
            </span>
            <span className="text-headline-lg font-bold text-primary truncate">
              {settings?.storeName ?? "TOKO POS"}
            </span>
            <span
              className={`hidden sm:inline-flex px-space-sm py-space-xs rounded-lg text-label-md items-center gap-1 shrink-0 ${
                online && pending === 0
                  ? "bg-primary-fixed text-on-primary-fixed"
                  : "bg-secondary-fixed text-on-secondary-fixed-variant"
              }`}
            >
              {online && pending === 0 ? (
                <>
                  <Wifi size={13} strokeWidth={2.4} /> Server Terhubung
                </>
              ) : (
                <>
                  <WifiOff size={13} strokeWidth={2.4} />
                  {pending > 0 ? `Offline • ${pending} antre` : "Offline Mode Aktif"}
                </>
              )}
            </span>
            {pending > 0 && (
              <button
                onClick={syncQueue}
                disabled={syncing}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-label-md hover:bg-surface-container-highest transition-colors disabled:opacity-60"
              >
                <RefreshCw size={13} className={syncing ? "animate-spin" : ""} />
                Sinkronkan
              </button>
            )}
          </div>

          <div className="flex items-center gap-space-md">
            <div className="text-right hidden sm:block">
              <p className="text-label-lg text-on-surface font-semibold">
                {settings?.cashier ?? "Budi Santoso"}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                {settings?.shift ?? "Kasir Shift 1"}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-headline-sm font-semibold shrink-0">
              {initials}
            </div>
          </div>
        </header>

        {/* Mobile nav row */}
        <div className="md:hidden flex shrink-0 border-b border-outline-variant bg-surface-container-low overflow-x-auto thin-scroll">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-label-lg whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-on-surface-variant"
                }`}
              >
                <Icon size={16} strokeWidth={2} />
                {label}
              </Link>
            );
          })}
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">{children}</div>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 animate-sheet-up">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface text-label-lg shadow-xl">
            <CheckCircle2 size={16} className="text-primary-fixed-dim" />
            {toast}
          </div>
        </div>
      )}

      {/* Shift close modal */}
      {shiftOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 animate-fade-in">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl animate-sheet-up overflow-hidden">
            <div className="flex items-center justify-between px-space-md py-3 border-b border-outline-variant bg-surface-container-low">
              <h2 className="text-headline-sm text-on-surface flex items-center gap-2">
                <LogOut size={17} /> Tutup Kasir — Ringkasan Shift
              </h2>
              <button
                onClick={() => setShiftOpen(false)}
                className="text-outline hover:text-on-surface"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-space-md flex flex-col gap-3">
              {shiftDone ? (
                <div className="text-center py-4">
                  <CheckCircle2 size={40} className="mx-auto text-primary mb-3" />
                  <p className="text-headline-md text-on-surface font-semibold">
                    Shift ditutup pukul {shiftDone}
                  </p>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    {settings?.cashier} • laporan tersimpan di Laporan.
                  </p>
                </div>
              ) : shiftStats ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <StatBox label="Omzet hari ini" value={rp(shiftStats.today.revenue)} big />
                    <StatBox label="Transaksi" value={String(shiftStats.today.transactions)} big />
                    <StatBox label="Tunai" value={rp(shiftStats.today.cash)} />
                    <StatBox label="Rata-rata belanja" value={rp(shiftStats.today.average)} />
                  </div>
                  <p className="text-body-sm text-on-surface-variant">
                    Pastikan laci uang cocok dengan tunai {rp(shiftStats.today.cash)} sebelum
                    menutup shift.
                  </p>
                </>
              ) : (
                <p className="text-body-md text-on-surface-variant py-4 text-center">
                  Memuat ringkasan shift…
                </p>
              )}
            </div>
            {!shiftDone && (
              <div className="flex gap-2 p-space-md border-t border-outline-variant bg-surface-container-low">
                <button
                  onClick={() => setShiftOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-outline-variant text-label-lg text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  Batal
                </button>
                <button
                  disabled={!shiftStats}
                  onClick={() =>
                    setShiftDone(
                      new Date().toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    )
                  }
                  className="flex-1 py-2.5 rounded-xl bg-error-container text-on-error-container text-label-lg font-semibold hover:opacity-90 transition-all disabled:opacity-50"
                >
                  Konfirmasi Tutup
                </button>
              </div>
            )}
            {shiftDone && (
              <div className="p-space-md border-t border-outline-variant bg-surface-container-low">
                <button
                  onClick={() => setShiftOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-label-lg font-semibold hover:bg-primary-container transition-colors"
                >
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({
  label,
  value,
  big,
}: {
  label: string;
  value: string;
  big?: boolean;
}) {
  return (
    <div className="bg-surface-container-low rounded-xl border border-outline-variant p-3">
      <p className="text-label-md text-on-surface-variant">{label}</p>
      <p
        className={`tnum font-bold text-primary mt-0.5 ${
          big ? "text-headline-md" : "text-headline-sm"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
