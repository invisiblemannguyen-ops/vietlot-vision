-- Chạy trong Supabase -> SQL Editor.
-- Bảng tạo bằng SQL mặc định KHÔNG bật RLS, nghĩa là ai có anon key (có trong code web) đều có thể ghi/xóa bảng đó.
-- Đoạn này bật RLS: web (anon) chỉ được ĐỌC prediction_evaluations; scraper dùng service_role và trigger vẫn ghi bình thường.

alter table public.prediction_evaluations enable row level security;
drop policy if exists "web doc prediction_evaluations" on public.prediction_evaluations;
create policy "web doc prediction_evaluations"
  on public.prediction_evaluations for select to anon, authenticated using (true);

-- Bảng lịch sử học trọng số: web không cần đọc, chỉ bật RLS (không policy = chặn anon hoàn toàn).
alter table public.model_config_history enable row level security;

-- Kiểm tra tình trạng RLS của các bảng còn lại (rowsecurity = false nghĩa là anon có thể ghi):
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
