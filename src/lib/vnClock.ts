import type { RegionId } from "@/components/Sidebar";

/** Toàn bộ logic ngày/giờ của web đều tính theo giờ Việt Nam, không phụ thuộc múi giờ của máy người dùng. */
export const VN_TZ = "Asia/Ho_Chi_Minh";

export const WEEKDAYS = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export interface VnNow {
  iso: string; // YYYY-MM-DD theo giờ VN
  hour: number;
  minute: number;
  weekday: number; // 0 = Chủ Nhật
}

export function getVnNow(date: Date = new Date()): VnNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  const y = Number(get("year"));
  const m = Number(get("month"));
  const d = Number(get("day"));
  return {
    iso: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")) % 24, // một số trình duyệt trả "24" lúc nửa đêm
    minute: Number(get("minute")),
    weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
  };
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** 2026-11-29 -> 29/11/2026 */
export function formatVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Giờ chốt hiển thị kết quả mới (đã có kết quả chính thức) của từng miền. */
export const PUBLISH_TIME: Record<RegionId, { hour: number; minute: number }> = {
  MN: { hour: 16, minute: 45 },
  MT: { hour: 17, minute: 45 },
  MB: { hour: 18, minute: 45 },
};

export function formatClock(t: { hour: number; minute: number }): string {
  return `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;
}

/**
 * Ngày của kỳ quay cần hiển thị ở tab Kết Quả.
 * Ví dụ Miền Nam: từ 16:45 ngày 29/11 đến 16:44 ngày 30/11 hiển thị kết quả ngày 29/11;
 * trước 16:45 ngày 29/11 vẫn hiển thị kết quả ngày 28/11.
 */
export function getResultDate(region: RegionId, now: VnNow = getVnNow()): string {
  const c = PUBLISH_TIME[region];
  const published = now.hour > c.hour || (now.hour === c.hour && now.minute >= c.minute);
  return published ? now.iso : addDays(now.iso, -1);
}
