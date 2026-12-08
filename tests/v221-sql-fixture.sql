-- Minimal stand-ins for the Supabase pieces v221-sms-status.sql touches (fake ids only). Used by tests/v221-errors.test.js against a throw-away local Postgres.
drop schema if exists auth cascade; drop schema if exists private cascade; drop table if exists public.app_docs, public.sms_keys cascade;
create schema auth; create schema private;
do $$ begin if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if; if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if; end $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
create table private.admins(user_id uuid primary key);
create table private.sms_rejects(id bigserial primary key, at timestamptz not null default now(), k text, reason text);
create table public.app_docs(user_id uuid, coll text, id text, data jsonb, updated_at timestamptz default now());
create table public.sms_keys(user_id uuid primary key, key text, day date, n int);
grant usage on schema public, auth to authenticated, anon;
grant select on public.app_docs, public.sms_keys to authenticated;
insert into private.admins values ('00000000-0000-0000-0000-0000000000aa');
insert into private.sms_rejects(at, k, reason) values (now() - interval '1 hour', 'ab12', 'wrong key'), (now() - interval '2 days', '', 'empty key'), (now() - interval '20 days', 'zz99', 'wrong key');
-- user 1: real message 5 h ago + a TEST CHECK row 1 min ago + key used today by the test; user 2: only a test row; user 3: nothing at all
insert into public.sms_keys values ('00000000-0000-0000-0000-000000000001', 'k1', current_date, 4), ('00000000-0000-0000-0000-000000000002', 'k2', current_date, 1),
 ('00000000-0000-0000-0000-000000000004', 'k4', null, 0), ('00000000-0000-0000-0000-000000000005', 'k5', current_date, 2);
-- user 4: no Shortcut (key never used), pasted a message once; user 5: broken Shortcut (last real row 5 days ago) but pasted a message 10 minutes ago
insert into public.app_docs values
 ('00000000-0000-0000-0000-000000000001', 'expenses', 'sms-0123456789abcdef', jsonb_build_object('src','sms','note','Shop','createdAt',(extract(epoch from now() - interval '5 hours')*1000)::bigint), now()),
 ('00000000-0000-0000-0000-000000000001', 'expenses', 'sms-fedcba9876543210', jsonb_build_object('src','sms','note','TEST CHECK 1'), now() - interval '1 minute'),
 ('00000000-0000-0000-0000-000000000002', 'expenses', 'sms-t2', jsonb_build_object('src','sms','note','TEST CHECK 2'), now()),
 ('00000000-0000-0000-0000-000000000002', 'expenses', 'manual', jsonb_build_object('note','Coffee'), now());
insert into public.app_docs values
 ('00000000-0000-0000-0000-000000000004', 'expenses', 'm4x9k2abcdefgh', jsonb_build_object('src','sms','note','Pasted','createdAt',(extract(epoch from now() - interval '1 hour')*1000)::bigint), now()),
 ('00000000-0000-0000-0000-000000000005', 'expenses', 'sms-aaaaaaaaaaaaaaaa', jsonb_build_object('src','sms','note','Real','createdAt',(extract(epoch from now() - interval '5 days')*1000)::bigint), now() - interval '5 days'),
 ('00000000-0000-0000-0000-000000000005', 'expenses', 'm4x9k2zzzzzzzz', jsonb_build_object('src','sms','note','Pasted','createdAt',(extract(epoch from now() - interval '10 minutes')*1000)::bigint), now() - interval '10 minutes'),
 ('00000000-0000-0000-0000-000000000001', 'income', 'sms-ai-raw-1234', jsonb_build_object('src','sms','note','AI','createdAt',(extract(epoch from now() - interval '3 hours')*1000)::bigint), now() - interval '3 hours');
