/**
 * ROI GIẢ LẬP (điểm ảo, không phải tiền thật).
 *
 * Mỗi đài mỗi kỳ có 100 điểm giả lập:
 *  - 50 điểm đặt vào Xiên Trượt. Nếu trúng thu về 100 điểm => hòa vốn cả kỳ.
 *  - 50 điểm còn lại chia cho 6 hạng mục (bao lô 2D, 3D, xiên 2, xiên 3, đầu đuôi, độc đắc)
 *    theo tỷ lệ trúng lịch sử của từng hạng mục (có làm mượt về mức ngẫu nhiên khi ít dữ liệu).
 *  - Tỷ lệ trả thưởng giả định = 1 / xác suất đoán ngẫu nhiên, nên một người đoán bừa có ROI kỳ vọng ~0%.
 *    Xác suất phụ thuộc cơ cấu giải: Miền Bắc (27 lô, 23 số 3 chữ số, 5 số đầu-đuôi)
 *    khác Miền Trung/Miền Nam (18 lô, 17 số 3 chữ số, 2 số đầu-đuôi).
 *  Đây là mô hình minh họa thống kê, KHÔNG phải tỷ lệ trả thưởng của bất kỳ đơn vị nào.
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
/** 6 hạng mục chia chung 50 điểm theo tỷ lệ trúng (không gồm xiên trượt). */
export const SPLIT_CATS: Cat[] = ["bao_lo_2d", "bao_lo_3d", "xien_2", "xien_3", "dau_duoi", "doc_dac"];

export const CAT_LABEL: Record<Cat, string> = {
  bao_lo_2d: "Bao lô 2 số",
  bao_lo_3d: "Bao lô 3 số",
  xien_2: "Xiên 2",
  xien_3: "Xiên 3",
  xien_truot: "Xiên trượt",
  dau_duoi: "Đầu đuôi",
  doc_dac: "Độc đắc",
};

export const BANK = 100;
export const HEDGE_STAKE = 50;
export const HEDGE_PAYOUT = 100; // trúng xiên trượt thu về đủ 100 điểm = hòa vốn
const PRIOR_K = 20; // số "kỳ ảo" kéo tỷ lệ trúng về mức ngẫu nhiên khi dữ liệu còn ít

export type RegionGroup = "MB" | "MNMT";
export const regionGroup = (region: string): RegionGroup => (region === "MB" ? "MB" : "MNMT");

const LOTS: Record<RegionGroup, { n2: number; n3: number; dd: number }> = {
  MB: { n2: 27, n3: 23, dd: 5 }, // 27 lô, 23 số 3 chữ số, Đb + 4 giải bảy
  MNMT: { n2: 18, n3: 17, dd: 2 }, // 18 lô, 17 số 3 chữ số, Đb + giải tám
};

export function baselineProb(g: RegionGroup): Record<Cat, number> {
  const L = LOTS[g];
  const p2 = 1 - Math.pow(0.99, L.n2);
  return {
    bao_lo_2d: p2,
    bao_lo_3d: 1 - Math.pow(0.999, L.n3),
    xien_2: p2 * p2,
    xien_3: p2 * p2 * p2,
    xien_truot: Math.pow(1 - p2, 4),
    dau_duoi: 1 - Math.pow(0.99, L.dd),
    doc_dac: 0.001,
  };
}

export function payoutMultiplier(g: RegionGroup): Record<Cat, number> {
  const p = baselineProb(g);
  const m = {} as Record<Cat, number>;
  ALL_CATS.forEach((c) => {
    m[c] = 1 / p[c];
  });
  m.xien_truot = HEDGE_PAYOUT / HEDGE_STAKE;
  return m;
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

export type Hits = Partial<Record<Cat, boolean | null>>;

export interface WinStats {
  n: Record<Cat, number>;
  w: Record<Cat, number>;
}

export const emptyStats = (): WinStats => ({ n: zero(), w: zero() });

export function addHits(s: WinStats, h: Hits): void {
  ALL_CATS.forEach((c) => {
    const v = h[c];
    if (v === true || v === false) {
      s.n[c] += 1;
      if (v) s.w[c] += 1;
    }
  });
}

export function statsFrom(list: { hits: Hits }[]): WinStats {
  const s = emptyStats();
  list.forEach((e) => addHits(s, e.hits));
  return s;
}

export function smoothedRate(s: WinStats, g: RegionGroup, c: Cat): number {
  const p = baselineProb(g)[c];
  return (s.w[c] + PRIOR_K * p) / (s.n[c] + PRIOR_K);
}

export function allocate(g: RegionGroup, s: WinStats): Record<Cat, number> {
  const rates = SPLIT_CATS.map((c) => smoothedRate(s, g, c));
  const sum = rates.reduce((a, b) => a + b, 0);
  const out = zero();
  SPLIT_CATS.forEach((c, i) => {
    out[c] = ((BANK - HEDGE_STAKE) * rates[i]) / sum;
  });
  out.xien_truot = HEDGE_STAKE;
  return out;
}

export interface Settlement {
  stakes: Record<Cat, number>;
  returns: Record<Cat, number>;
  total: number;
  roiPct: number;
  hit: number;
  evaluated: number;
}

/** Quyết toán một kỳ. Hạng mục chưa có dự đoán/kết quả (null) được hoàn lại điểm cược. */
export function settle(g: RegionGroup, s: WinStats, hits: Hits): Settlement {
  const stakes = allocate(g, s);
  const mult = payoutMultiplier(g);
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

/** ROI trung bình của N kỳ gần nhất, mỗi kỳ chia điểm bằng tỷ lệ trúng của các kỳ TRƯỚC nó (không nhìn trước). */
export function simulateHistory(
  g: RegionGroup,
  evalsAsc: { hits: Hits }[],
  lastN = 30
): { draws: number; roiPct: number | null } {
  const stats = emptyStats();
  const rows: Settlement[] = [];
  evalsAsc.forEach((e) => {
    rows.push(settle(g, stats, e.hits));
    addHits(stats, e.hits);
  });
  const tail = rows.slice(-lastN);
  if (tail.length === 0) return { draws: 0, roiPct: null };
  return { draws: tail.length, roiPct: tail.reduce((a, r) => a + r.roiPct, 0) / tail.length };
}

export function formatPct(x: number): string {
  const sign = x > 0 ? "+" : "";
  const v = Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1);
  return `${sign}${v}%`;
}
