-- Atomic status change: updates the order, writes the activity log and moves stock.
-- SECURITY INVOKER (default) so RLS still applies to the signed-in user.
create or replace function public.change_order_status(p_order uuid, p_status text, p_force boolean default false)
returns jsonb language plpgsql as $$
declare
  o public.orders%rowtype;
  will_deduct boolean;
  short jsonb;
  ln record;
begin
  if p_status not in ('NEW','ADVANCE_PAID','SOURCING','PACKING','READY','DELIVERED','CANCELLED') then
    raise exception 'invalid status %', p_status;
  end if;
  select * into o from public.orders where id = p_order and deleted_at is null for update;
  if not found then raise exception 'order not found'; end if;
  if o.status = p_status then return jsonb_build_object('ok', true, 'unchanged', true); end if;

  will_deduct := p_status in ('PACKING','READY','DELIVERED');

  if will_deduct and not o.stock_deducted then
    select coalesce(jsonb_agg(jsonb_build_object('item_id', x.item_id, 'name', x.name, 'needed', x.need, 'available', x.stock_qty)), '[]'::jsonb)
      into short
      from (
        select oi.item_id, i.name, sum(oi.qty)::int as need, i.stock_qty
        from public.order_items oi join public.items i on i.id = oi.item_id
        where oi.order_id = p_order and oi.item_id is not null
        group by oi.item_id, i.name, i.stock_qty
        having sum(oi.qty) > i.stock_qty
      ) x;
    if jsonb_array_length(short) > 0 and not p_force then
      return jsonb_build_object('ok', false, 'shortages', short);
    end if;
    for ln in select item_id, sum(qty)::int as qty from public.order_items where order_id = p_order and item_id is not null group by item_id loop
      update public.items set stock_qty = stock_qty - ln.qty where id = ln.item_id;
      insert into public.stock_movements(item_id, delta, reason, order_id, actor, note)
        values (ln.item_id, -ln.qty, 'used_in_order', p_order, auth.uid(), o.order_no);
    end loop;
    update public.orders set stock_deducted = true where id = p_order;
  elsif not will_deduct and o.stock_deducted then
    for ln in select item_id, sum(qty)::int as qty from public.order_items where order_id = p_order and item_id is not null group by item_id loop
      update public.items set stock_qty = stock_qty + ln.qty where id = ln.item_id;
      insert into public.stock_movements(item_id, delta, reason, order_id, actor, note)
        values (ln.item_id, ln.qty, case when p_status = 'CANCELLED' then 'order_cancelled' else 'correction' end, p_order, auth.uid(), o.order_no);
    end loop;
    update public.orders set stock_deducted = false where id = p_order;
  end if;

  update public.orders set status = p_status where id = p_order;
  insert into public.order_events(order_id, kind, from_status, to_status, actor)
    values (p_order, 'status', o.status, p_status, auth.uid());
  return jsonb_build_object('ok', true);
end $$;

-- Manual stock adjustment with a history row.
create or replace function public.adjust_stock(p_item uuid, p_delta int, p_reason text, p_note text default null)
returns void language plpgsql as $$
begin
  if p_delta = 0 then return; end if;
  update public.items set stock_qty = stock_qty + p_delta where id = p_item and deleted_at is null;
  if not found then raise exception 'item not found'; end if;
  insert into public.stock_movements(item_id, delta, reason, note, actor) values (p_item, p_delta, p_reason, p_note, auth.uid());
end $$;

-- Buy stock: records an expense AND raises stock in one step.
create or replace function public.log_stock_purchase(p_item uuid, p_qty int, p_amount_paise int, p_date date, p_note text default null)
returns uuid language plpgsql as $$
declare eid uuid; iname text;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_qty <= 0 then raise exception 'qty must be positive'; end if;
  select name into iname from public.items where id = p_item and deleted_at is null;
  if not found then raise exception 'item not found'; end if;
  insert into public.expenses(spent_on, category, amount_paise, note)
    values (p_date, 'stock', p_amount_paise, coalesce(p_note, 'Bought ' || p_qty || ' × ' || iname)) returning id into eid;
  update public.items set stock_qty = stock_qty + p_qty where id = p_item;
  insert into public.stock_movements(item_id, delta, reason, expense_id, note, actor)
    values (p_item, p_qty, 'purchase', eid, p_note, auth.uid());
  return eid;
end $$;

-- Public status page: returns ONLY non-personal progress info for one secret token.
create or replace function public.get_order_status(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_no', o.order_no,
    'status', o.status,
    'delivery_date', o.delivery_date,
    'price_paise', o.price_paise,
    'advance_paise', o.advance_paise,
    'advance_paid', exists (select 1 from public.payments p where p.order_id = o.id and p.kind = 'advance' and p.paid_at is not null),
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', e.to_status, 'at', e.created_at) order by e.created_at)
                         from public.order_events e where e.order_id = o.id and e.kind = 'status'), '[]'::jsonb)
  )
  from public.orders o
  where o.public_token = p_token and o.deleted_at is null
$$;
revoke all on function public.get_order_status(text) from public;
grant execute on function public.get_order_status(text) to anon, authenticated;

-- Fixed-window rate limiter used by the public order form (service role only).
create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_secs int)
returns boolean language plpgsql security definer set search_path = public as $$
declare r public.rate_limits%rowtype;
begin
  insert into public.rate_limits(key, window_start, hits) values (p_key, now(), 1)
    on conflict (key) do update set
      hits = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_secs) then 1 else public.rate_limits.hits + 1 end,
      window_start = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_secs) then now() else public.rate_limits.window_start end
    returning * into r;
  return r.hits <= p_max;   -- true = allowed
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
