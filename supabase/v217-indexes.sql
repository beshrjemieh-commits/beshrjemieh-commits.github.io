-- v217 (optional, NOT applied): speeds up the two new read patterns. The app works without it.
-- 1) "rows changed since the last sync" (refresh on resume): where user_id = me and coll = X and updated_at >= T
-- 2) the 12-month window for expenses/income: where coll = X and data->>'date' >= 'YYYY-MM-DD'
-- Check first that app_docs has the columns user_id, coll, id, data, updated_at (the app already writes updated_at on every save).
create index if not exists app_docs_sync_idx on public.app_docs (user_id, coll, updated_at);
create index if not exists app_docs_date_idx on public.app_docs (user_id, coll, (data->>'date'));
