-- v221 "show the errors" (NOT applied; Amin applies it after Mizan's check). Safe to run more than once. Additive and read-only: nothing existing is changed.
-- 1) public.my_sms_status(): the caller's OWN bank-message status. One row: last_at = newest REAL bank message
--    (a saved expense/income row that log_sms wrote or that came from its held messages: id 'sms-<16 hex>', 'sms-ai-...' or 'sms-chk-...'; NOT a pasted message (random base-36 id), NOT the "TEST CHECK" row of "Send a test"; or a message waiting for a check/AI). Null when the key was never used (sms_keys.day is null): nothing to warn about. Rows written before v221 need no marker.
--    key_day / key_n = last day the key was used and calls that day (informational only: the app's own test uses the right key, so these cannot prove the Shortcut works).
--    Returns nothing when not signed in. Never returns the key.
-- 2) public.admin_sms_rejects(): owner only (private.admins, same check as admin_friend_activity). Recent rejected bank messages: time + reason ONLY.
--    The rejected key (private.sms_rejects.k, now the last 4 characters only) is never selected. Non-owners and signed-out callers get an EMPTY result.
create or replace function public.my_sms_status()
returns table(last_at timestamptz, key_day date, key_n int)
language sql stable security definer set search_path = public, private, pg_temp as $$
  select case when k.day is null then null else
         (select max(case when d.coll in ('expenses', 'income')
                          then coalesce(case when d.data->>'createdAt' ~ '^[0-9]{10,13}$' then to_timestamp((d.data->>'createdAt')::numeric / (case when length(d.data->>'createdAt') > 11 then 1000 else 1 end)) end, d.updated_at)
                          else d.updated_at end)
          from public.app_docs d
          where d.user_id = auth.uid()
            and ((d.coll in ('expenses', 'income') and d.data->>'src' = 'sms' and d.id ~ '^sms-([0-9a-f]{16}$|ai-|chk-)' and coalesce(d.data->>'note', '') not like 'TEST CHECK%')
                 or d.coll in ('smscheck', 'smsraw'))) end as last_at,
         k.day, k.n
  from (select 1) one left join public.sms_keys k on k.user_id = auth.uid()
  where auth.uid() is not null
$$;
revoke all on function public.my_sms_status() from public, anon;
grant execute on function public.my_sms_status() to authenticated;

create or replace function public.admin_sms_rejects()
returns table(at timestamptz, reason text)
language sql stable security definer set search_path = public, private, pg_temp as $$
  select r.at, r.reason
  from private.sms_rejects r
  where auth.uid() is not null
    and exists (select 1 from private.admins a where a.user_id = auth.uid())
    and r.at > now() - interval '14 days'
  order by r.at desc
  limit 100
$$;
revoke all on function public.admin_sms_rejects() from public, anon;
grant execute on function public.admin_sms_rejects() to authenticated;
