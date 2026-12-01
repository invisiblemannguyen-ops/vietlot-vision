// Lớp truy cập dữ liệu mới (đọc thẳng các bảng đã đồng bộ ở Supabase).
// Tự tìm Supabase client trong "@/lib/supabase" dù file đó export tên `supabase`, `client` hay `default`.
import * as sbModule from "@/lib/supabase";
import type { Cat, Hits } from "@/lib/simRoi";

export interface PrizeBoard {
  drawDate: string;
  special: string;
  g1: string[];
  g2: string[];
  g3: string[];
  g4: string[];
  g5: string[];
  g6: string[];
  g7: string[];
  g8: string[];
}

export interface PredictionSet {
  bao_lo_2d: string | null;
  bao_lo_3d: string | null;
  xien_2: string[] | null;
  xien_3: string[] | null;
  xien_truot: string[] | null;
  dau_duoi: string | null;
  doc_dac: string | null;
}

export interface EvaluationRow {
  draw_date: string;
  predicted: PredictionSet;
  hits: Hits;
}

function db(): any {
  const m = sbModule as any;
  const c = m["supabase"] ?? m["default"] ?? m["client"];
  if (!c || typeof c.from !== "function") {
    throw new Error("Không tìm thấy Supabase client trong '@/lib/supabase'");
  }
  return c;
}

const digits = (v: unknown): string => String(v ?? "").replace(/[^0-9]/g, "");

function takeAt(raw: string[], from: number, n: number): string[] {
  return raw.slice(from, from + n);
}

/** raw_prizes lưu theo thứ tự: Đb, G1, G2, ... (MB: đến G7, 27 giải; MN/MT: đến G8, 18 giải). */
export function boardFromRaw(drawDate: string, special: string, raw: string[], isMB: boolean): PrizeBoard {
  if (isMB) {
    return {
      drawDate,
      special,
      g1: takeAt(raw, 1, 1),
      g2: takeAt(raw, 2, 2),
      g3: takeAt(raw, 4, 6),
      g4: takeAt(raw, 10, 4),
      g5: takeAt(raw, 14, 6),
      g6: takeAt(raw, 20, 3),
      g7: takeAt(raw, 23, 4),
      g8: [],
    };
  }
  return {
    drawDate,
    special,
    g1: takeAt(raw, 1, 1),
    g2: takeAt(raw, 2, 1),
    g3: takeAt(raw, 3, 2),
    g4: takeAt(raw, 5, 7),
    g5: takeAt(raw, 12, 1),
    g6: takeAt(raw, 13, 3),
    g7: takeAt(raw, 16, 1),
    g8: takeAt(raw, 17, 1),
  };
}

export async function fetchPrizeBoard(stationId: string, dateIso: string, isMB: boolean): Promise<PrizeBoard | null> {
  try {
    const { data, error } = await db()
      .from("draw_results")
      .select("draw_date, special_prize, all_prizes")
      .eq("station_id", stationId)
      .eq("draw_date", dateIso)
      .limit(1);
    if (error || !data || data.length === 0) return null;
    const row = data[0] as any;
    const rawList = row?.all_prizes?.raw_prizes;
    const raw: string[] = Array.isArray(rawList) ? rawList.map((x: unknown) => digits(x)) : [];
    return boardFromRaw(String(row.draw_date ?? dateIso), digits(row.special_prize), raw, isMB);
  } catch {
    return null;
  }
}

const strArr = (v: unknown): string[] | null =>
  Array.isArray(v) && v.length > 0 ? v.map((x) => String(x)) : null;
const firstStr = (v: unknown): string | null => (Array.isArray(v) && v.length > 0 ? String(v[0]) : null);

/** Dự đoán do database (thuật toán decay + tự học) tạo ra cho kỳ quay `dateIso`. */
export async function fetchPrediction(stationId: string, dateIso: string): Promise<PredictionSet | null> {
  try {
    const { data, error } = await db()
      .from("predictions")
      .select(
        "predicted_bao_lo_2d, predicted_bao_lo_3d, predicted_xien_2, predicted_xien_3, predicted_xien_truot, predicted_dau_duoi, predicted_doc_dac, created_at"
      )
      .eq("station_id", stationId)
      .eq("target_draw_date", dateIso)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error || !data || data.length === 0) return null;
    const r = data[0] as any;
    return {
      bao_lo_2d: firstStr(r.predicted_bao_lo_2d),
      bao_lo_3d: firstStr(r.predicted_bao_lo_3d),
      xien_2: strArr(r.predicted_xien_2),
      xien_3: strArr(r.predicted_xien_3),
      xien_truot: strArr(r.predicted_xien_truot),
      dau_duoi: firstStr(r.predicted_dau_duoi),
      doc_dac: firstStr(r.predicted_doc_dac),
    };
  } catch {
    return null;
  }
}

/** Các kỳ đã được chấm (dự đoán vs kết quả thật), trả về theo thứ tự cũ -> mới. */
export async function fetchEvaluations(stationId: string, limit = 120): Promise<EvaluationRow[]> {
  try {
    const { data, error } = await db()
      .from("prediction_evaluations")
      .select("draw_date, predicted, hits")
      .eq("station_id", stationId)
      .order("draw_date", { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    const rows = (data as any[]).map((r) => ({
      draw_date: String(r.draw_date).slice(0, 10),
      predicted: {
        bao_lo_2d: r.predicted?.bao_lo_2d ?? null,
        bao_lo_3d: r.predicted?.bao_lo_3d ?? null,
        xien_2: strArr(r.predicted?.xien_2),
        xien_3: strArr(r.predicted?.xien_3),
        xien_truot: strArr(r.predicted?.xien_truot),
        dau_duoi: r.predicted?.dau_duoi ?? null,
        doc_dac: r.predicted?.doc_dac ?? null,
      } as PredictionSet,
      hits: (r.hits ?? {}) as Hits,
    }));
    return rows.reverse();
  } catch {
    return [];
  }
}

/** Dạng hiển thị của một dự đoán. */
export function formatPrediction(cat: Cat, p: PredictionSet | null): string {
  if (!p) return "-";
  switch (cat) {
    case "bao_lo_2d":
      return p.bao_lo_2d ?? "-";
    case "bao_lo_3d":
      return p.bao_lo_3d ?? "-";
    case "xien_2":
      return p.xien_2?.join(", ") ?? "-";
    case "xien_3":
      return p.xien_3?.join(", ") ?? "-";
    case "xien_truot":
      return p.xien_truot?.join(", ") ?? "-";
    case "dau_duoi":
      return p.dau_duoi && p.dau_duoi.length >= 2 ? `Đầu ${p.dau_duoi[0]} - Đuôi ${p.dau_duoi[1]}` : "-";
    case "doc_dac":
      return p.doc_dac ?? "-";
    default:
      return "-";
  }
}

// ---------- Khớp mã đài giữa lịch quay trên web và bảng stations ở database ----------
const normalize = (s: string): string =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

const ALIAS: Record<string, string> = {
  HOCHIMINH: "TPHCM",
  HCM: "TPHCM",
  DACLAC: "DAKLAK",
  DAKLAC: "DAKLAK",
  DACNONG: "DAKNONG",
  THUATHIENHUE: "TTHUE",
  HUE: "TTHUE",
  BARIAVUNGTAU: "VUNGTAU",
};

export function resolveStationId(
  st: { id: string; name?: string },
  dbStations: { id: string; name: string }[]
): string {
  const byNorm = new Map<string, string>();
  dbStations.forEach((s) => byNorm.set(normalize(s.id), s.id));
  const candidates = [normalize(st.id), normalize(st.name || "")].filter(Boolean);
  for (const c of candidates) {
    if (byNorm.has(c)) return byNorm.get(c) as string;
    const a = ALIAS[c];
    if (a && byNorm.has(a)) return byNorm.get(a) as string;
  }
  const byName = dbStations.find((s) => normalize(s.name) === normalize(st.name || ""));
  if (byName) return byName.id;
  return candidates[0] || st.id;
}
