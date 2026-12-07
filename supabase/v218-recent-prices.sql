-- v218 (NOT applied; Amin applies it after Mizan's check). Safe to run more than once. Additive and read-only: community_prices() is left untouched.
-- community_prices_recent(days): for the "cheaper elsewhere" line on a bill. Per product (lk) and store it returns the LOWEST price seen within the
-- last `days` days (default 14, 1..120) and the EXACT date of that same price row, so a fresh date can never sit beside an older low price.
-- Same filters as community_prices(): other users only, only users who share prices, no "(online)" stores, valid positive prices,
-- sensitive items only when 2+ people (same rule), shared product name when there is one.
-- Privacy: price_date is returned only when 2+ people share the product; with one person it is NULL (the price is still inside the window by construction).
-- Signed-in users only (authenticated), like community_prices().
create or replace function public.community_prices_recent(days int default 14)
returns table(lk text, item text, size text, store text, price numeric, price_date text, people int)
language sql stable security definer set search_path = public, private as $$
  with rows as (
    select d.user_id, d.data->>'item' as item, coalesce(d.data->>'size', '') as size, d.data->>'store' as store,
           (d.data->>'price')::numeric as price, d.data->>'date' as date, private.canon(d.data->>'item', d.data->>'size') lk
    from app_docs d
    where d.coll = 'prices' and d.user_id <> auth.uid()
      and d.user_id in (select private.price_sharers())
      and coalesce(d.data->>'store', '') !~* '\(online\)'
      and (d.data->>'price') ~ '^[0-9]+(\.[0-9]+)?$' and (d.data->>'price')::numeric > 0
      and coalesce(d.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$'
      and d.data->>'date' >= to_char(now() - make_interval(days => greatest(1, least(coalesce(days, 14), 120))), 'YYYY-MM-DD')
      and d.data->>'date' <= to_char(now() + interval '1 day', 'YYYY-MM-DD')
  ), g as (
    select lk, lower(trim(coalesce(store, ''))) sk, count(distinct user_id)::int people, bool_or(private.price_sensitive(item, store)) sens
    from rows group by lk, lower(trim(coalesce(store, '')))
  ), best as (
    select distinct on (lk, lower(trim(coalesce(store, '')))) lk, lower(trim(coalesce(store, ''))) sk, item, size, store, price, date
    from rows order by lk, lower(trim(coalesce(store, ''))), price asc, date desc
  )
  select b.lk, coalesce(n.name, b.item), coalesce(n.size, b.size), b.store, b.price, case when g.people >= 2 then b.date else null end, g.people
  from g join best b on b.lk = g.lk and b.sk = g.sk
  left join product_names n on n.lk = b.lk
  where g.people >= 2 or not g.sens
  limit 5000
$$;
revoke all on function public.community_prices_recent(int) from public, anon;
grant execute on function public.community_prices_recent(int) to authenticated;
