import { useCallback, useEffect, useState } from "react";
import { SUPABASE_CONFIGURED } from "@/lib/supabase";
import { fetchStations, type StationRow } from "@/lib/stations";

export function useStations() {
  const [stations, setStations] = useState<StationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!SUPABASE_CONFIGURED) {
      setError("Thiếu biến môi trường VITE_SUPABASE_URL khi build web (đặt trong Cloudflare → Settings → Build → Variables).");
      setLoading(false);
      return;
    }
    try {
      setStations(await fetchStations());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được danh sách đài");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { stations, loading, error, reload: load };
}
