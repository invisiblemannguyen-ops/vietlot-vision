import { supabase } from "@/lib/supabase";
import { REGION_FROM_DB, type RegionId } from "@/lib/regions";

export interface StationRow {
  id: string; // đúng station_id trong database (TPHCM, TAYNINH, MB...)
  name: string;
  region: RegionId;
  drawDays: number[]; // ISO: 1 = Thứ 2 ... 7 = Chủ Nhật
}

/** Đọc danh sách đài và lịch quay (cột draw_days) từ bảng stations. */
export async function fetchStations(): Promise<StationRow[]> {
  const { data, error } = await supabase.from("stations").select("id, name, region, draw_days").order("name");
  if (error) throw new Error(error.message);
  const rows: StationRow[] = [];
  (data ?? []).forEach((r: any) => {
    const region = REGION_FROM_DB[String(r.region ?? "").toUpperCase()];
    if (!region) return;
    rows.push({
      id: String(r.id),
      name: String(r.name ?? r.id),
      region,
      drawDays: Array.isArray(r.draw_days) ? r.draw_days.map((x: unknown) => Number(x)) : [],
    });
  });
  return rows;
}

/** Thứ trong tuần kiểu JS (0 = Chủ Nhật) -> kiểu ISO (1..7). */
export const isoDow = (jsDay: number): number => (jsDay === 0 ? 7 : jsDay);

/** Các đài của một miền có quay vào ngày `jsDay` (0 = Chủ Nhật ... 6 = Thứ 7). */
export function stationsOnWeekday(stations: StationRow[], region: RegionId, jsDay: number): StationRow[] {
  const d = isoDow(jsDay);
  return stations.filter((s) => s.region === region && s.drawDays.includes(d));
}
