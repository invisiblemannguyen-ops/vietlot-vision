/**
 * ROI GIẢ LẬP (xu ảo, không phải tiền thật).
 * Mỗi đài mỗi kỳ có 1.000 xu ảo, chia theo bảng cố định dưới đây và trả thưởng theo hệ số giả định.
 * Miền Bắc và Miền Trung/Miền Nam dùng hai bảng khác nhau.
 */

export type Cat =
  | "bao_lo_2d"
  | "bao_lo_3d"
  | "xien_2"
  | "xien_3"
  | "xien_truot"
  | "dau_duoi"
  | "doc_dac";

export const ALL_CATS: Cat[] = ["bao_lo_2d", "bao_lo_3d", "xien_2", "xien_3", "xien_truot", "dau_duoi", "doc_dac"];

export const CAT_LABEL: Record<Cat, string> = {
  bao_lo_2d: "Bao lô 2 số",
  bao_lo_3d: "Bao lô 3 số",
  xien_2: "Xiên 2",
  xien_3: "Xiên 3",
  xien_truot: "Xiên trượt",
  dau_duoi: "Đầu đuôi",
  doc_dac: "Độc đắc",
};

/** Vốn giả lập mỗi đài mỗi kỳ. */
export const BANK = 1000;
/** ROI chỉ tính cho các kỳ quay từ ngày này trở đi (các kỳ trước coi như đã reset về 0). */
export const ROI_START_DATE = "2026-12-03";
/** Số kỳ gần nhất dùng để tính ROI trung bình. */
export const ROI_WINDOW = 10;

export type RegionGroup = "MB" | "MNMT";
export const regionGroup = (region: string): RegionGroup => (region === "MB" ? "MB" : "MNMT");

/** Số xu đặt cho từng hạng mục (mỗi bảng cộng đúng 1.000). */
export const STAKES: Record<RegionGroup, Record<Cat, number>> = {
  MNMT: { xien_truot: 648, bao_lo_2d: 234, xien_2: 45, dau_duoi: 26, bao_lo_3d: 34, xien_3: 9, doc_dac: 4 },
  MB: { xien_truot: 479, bao_lo_2d: 324, xien_2: 70, dau_duoi: 60, bao_lo_3d: 46, xien_3: 19, doc_dac: 2 },
};

/** Hệ số "1 ăn X": trúng thì thu về điểm đặt × X, trượt thì mất. */
export const PAYOUT: Record<RegionGroup, Record<Cat, number>> = {
  MNMT: { xien_truot: 2.0, bao_lo_2d: 5.5, xien_2: 29, dau_duoi: 49.5, bao_lo_3d: 57.0, xien_3: 160.0, doc_dac: 975 },
  MB: { xien_truot: 2.5, bao_lo_2d: 3.65, xien_2: 17.0, dau_duoi: 19.8, bao_lo_3d: 42.0, xien_3: 65.0, doc_dac: 975.0 },
};

export type Hits = Partial<Record<Cat, boolean | null>>;

export interface Settlement {
  stakes: Record<Cat, number>;
  returns: Record<Cat, number>;
  total: number;
  roiPct: number;
  hit: number;
  evaluated: number;
}

const zero = (): Record<Cat, number> => ({
  bao_lo_2d: 0,
  bao_lo_3d: 0,
  xien_2: 0,
  xien_3: 0,
  xien_truot: 0,
  dau_duoi: 0,
  doc_dac: 0,
});

/** Quyết toán một kỳ. Hạng mục chưa có dự đoán/kết quả (null) được hoàn lại số xu đã đặt. */
export function settle(g: RegionGroup, hits: Hits): Settlement {
  const stakes = { ...STAKES[g] };
  const mult = PAYOUT[g];
  const returns = zero();
  let total = 0;
  let hit = 0;
  let evaluated = 0;
  ALL_CATS.forEach((c) => {
    const h = hits[c];
    if (h === true) {
      returns[c] = stakes[c] * mult[c];
      hit += 1;
      evaluated += 1;
    } else if (h === false) {
      returns[c] = 0;
      evaluated += 1;
    } else {
      returns[c] = stakes[c];
    }
    total += returns[c];
  });
  return { stakes, returns, total, roiPct: ((total - BANK) / BANK) * 100, hit, evaluated };
}

/** ROI trung bình của `lastN` kỳ gần nhất tính từ ROI_START_DATE. Chưa có kỳ nào thì ROI = 0. */
export function simulateHistory(
  g: RegionGroup,
  evalsAsc: { draw_date: string; hits: Hits }[],
  lastN: number = ROI_WINDOW
): { draws: number; roiPct: number } {
  const counted = evalsAsc.filter((e) => e.draw_date >= ROI_START_DATE).slice(-lastN);
  if (counted.length === 0) return { draws: 0, roiPct: 0 };
  const rois = counted.map((e) => settle(g, e.hits).roiPct);
  return { draws: counted.length, roiPct: rois.reduce((a, b) => a + b, 0) / rois.length };
}

export function formatPct(x: number): string {
  const sign = x > 0 ? "+" : "";
  const v = Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1);
  return `${sign}${v}%`;
}

export function formatCoin(n: number): string {
  return Math.round(n).toLocaleString("vi-VN");
}
