const rupiah = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/** Rp 38.500 */
export function rp(value: number): string {
  return `Rp ${rupiah.format(Math.round(value))}`;
}

/** 38.500 (no prefix — for aligned numeric columns) */
export function num(value: number): string {
  return rupiah.format(Math.round(value));
}

export function receiptDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function clockTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
