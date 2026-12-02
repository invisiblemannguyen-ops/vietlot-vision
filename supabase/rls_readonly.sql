-- Chạy trong Supabase -> SQL Editor. Mục tiêu: web (khóa anon) chỉ được ĐỌC, không được ghi/xóa.
-- Scraper dùng service_role và các trigger vẫn ghi bình thường (service_role bỏ qua RLS).

-- BƯỚC 1 (tùy chọn): xem các policy hiện có để biết vì sao web không đọc được dữ liệu
select tablename, policyname, roles, cmd, qual
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- BƯỚC 2: bật RLS và cho phép đọc công khai 4 bảng web cần đọc
do $$
declare t text;
begin
  foreach t in array array['stations', 'draw_results', 'predictions', 'prediction_evaluations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "web_read_%1$s" on public.%1$I', t);
    execute format('create policy "web_read_%1$s" on public.%1$I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- Bảng lịch sử học trọng số: web không cần đọc -> bật RLS, không tạo policy (chặn anon hoàn toàn)
alter table public.model_config_history enable row level security;

-- BƯỚC 3: kiểm tra. Mỗi bảng phải có rowsecurity = true.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
