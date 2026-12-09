-- Row Level Security on EVERY table.
-- Public (anon) visitors get NO table access. The public order form and status page run on the
-- server (service role, after Zod validation + rate limiting) and the status page additionally
-- exposes only the get_order_status(token) function below.
do $$
declare t text;
begin
  foreach t in array array['profiles','staff_invites','settings','message_templates','suppliers','items','gift_templates','gift_template_items','ambassadors','orders','order_items','payments','order_events','expenses','stock_movements','ideas','rate_limits']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- staff = admin or helper (read/write)
do $$
declare t text;
begin
  foreach t in array array['suppliers','items','gift_templates','gift_template_items','orders','order_items','payments','order_events','stock_movements','ideas']
  loop
    execute format('create policy "staff all" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- admin only: money, settings, team
do $$
declare t text;
begin
  foreach t in array array['expenses','ambassadors','staff_invites']
  loop
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy "admin all" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "staff read templates" on public.message_templates for select to authenticated using (public.is_staff());
create policy "admin write templates" on public.message_templates for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- rate_limits: no policies => nobody but service role / security definer functions.

-- ───────── Storage: one bucket for product photos, gift photos and receipts ─────────
-- Public read (file names are random UUIDs), staff-only write.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;
create policy "photos staff insert" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_staff());
create policy "photos staff update" on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_staff());
create policy "photos staff delete" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_staff());
