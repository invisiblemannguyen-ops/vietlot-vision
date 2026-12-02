/** Hằng số dùng chung cho 3 miền (không phụ thuộc Supabase). */
export type RegionId = "MB" | "MT" | "MN";

/** Mã miền lưu trong bảng stations ở database -> mã miền của giao diện. */
export const REGION_FROM_DB: Record<string, RegionId> = {
  BAC: "MB",
  MB: "MB",
  XSMB: "MB",
  TRUNG: "MT",
  MT: "MT",
  XSMT: "MT",
  NAM: "MN",
  MN: "MN",
  XSMN: "MN",
};

export const REGION_TITLE: Record<RegionId, string> = {
  MB: "Miền Bắc",
  MT: "Miền Trung",
  MN: "Miền Nam",
};

/** Giờ quay thưởng hằng ngày của từng miền. */
export const DRAW_TIME: Record<RegionId, string> = {
  MB: "18:15",
  MT: "17:15",
  MN: "16:15",
};
