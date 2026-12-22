-- Schedules per action, daily notes, and the daily reminder (web push).
-- Safe to run while the previous version of the app is still live.

-- ---------- schedules ----------
-- History, oldest first: [{"kind":"daily","from":"2026-12-14"},
--   {"kind":"days","days":[0,2,4],"from":…}, {"kind":"weekly","times":3,"from":…}]
-- Monday = 0. An empty array means daily.
create function public.valid_schedule(s jsonb) returns boolean
  language sql immutable as $$
  select case when jsonb_typeof(s) <> 'array' then false else not exists (
    select 1 from jsonb_array_elements(s) e where not coalesce(
      (e->>'from') ~ '^\d{4}-\d{2}-\d{2}$' and case e->>'kind'
        when 'daily' then true
        when 'weekly' then (e->'times') in ('1', '2', '3', '4', '5', '6')
        when 'days' then jsonb_typeof(e->'days') = 'array'
          and (e->'days') <> '[]'::jsonb
          and (e->'days') <@ '[0,1,2,3,4,5,6]'::jsonb
        else false end, false)) end
$$;

alter table public.actions add column schedule jsonb not null default '[]'::jsonb
  check (public.valid_schedule(schedule));

drop function public.create_action(uuid, int, text, text, text, numeric, date);
create function public.create_action(
  p_aspect_id uuid, p_position int, p_title text, p_type text,
  p_unit text, p_target numeric, p_effective_from date, p_schedule jsonb default null
) returns public.actions language plpgsql security invoker as $$
declare r public.actions;
begin
  if p_type = 'numeric' and (p_target is null or p_target <= 0) then
    raise exception 'Isi target awal untuk aksi angka';
  end if;
  insert into public.actions (aspect_id, position, title, type, unit, current_target, schedule)
    values (p_aspect_id, p_position, p_title, p_type,
            case when p_type = 'numeric' then p_unit end,
            case when p_type = 'numeric' then p_target end,
            case when p_schedule is null or p_type = 'milestone' then '[]'::jsonb
                 else jsonb_build_array(p_schedule || jsonb_build_object('from', p_effective_from)) end)
    returning * into r;
  if p_type = 'numeric' then
    insert into public.target_history (action_id, target, effective_from, reason)
      values (r.id, p_target, p_effective_from, 'initial');
  end if;
  return r;
end $$;

-- Changes the schedule from `p_from` on. Actions made before schedules existed have no history:
-- their first schedule describes how they were always meant, so it covers the past too.
create function public.set_schedule(p_action_id uuid, p_schedule jsonb, p_from date) returns void
  language plpgsql security invoker as $$
begin
  update public.actions a set schedule = coalesce((
      select jsonb_agg(e order by e->>'from') from jsonb_array_elements(a.schedule) e
      where (e->>'from') < p_from::text), '[]'::jsonb)
    || jsonb_build_array(p_schedule || jsonb_build_object('from', p_from))
    where a.id = p_action_id and a.type <> 'milestone' and a.removed_at is null;
  if not found then raise exception 'Aksi tidak ditemukan'; end if;
  -- a suggestion made under the old schedule no longer fits
  update public.suggestions set resolved = 'dismissed', resolved_at = now()
    where action_id = p_action_id and resolved is null;
end $$;

create or replace function public.create_mandalart(p jsonb) returns uuid
  language plpgsql security invoker as $$
declare
  m_id uuid;
  asp jsonb;
  act jsonb;
  asp_id uuid;
begin
  insert into public.mandalarts (goal, period_start, period_end)
    values (trim(p->>'goal'), (p->>'period_start')::date, (p->>'period_end')::date)
    returning id into m_id;
  for asp in select * from jsonb_array_elements(coalesce(p->'aspects', '[]'::jsonb)) loop
    insert into public.aspects (mandalart_id, position, title)
      values (m_id, (asp->>'position')::int, trim(asp->>'title'))
      returning id into asp_id;
    for act in select * from jsonb_array_elements(coalesce(asp->'actions', '[]'::jsonb)) loop
      perform public.create_action(
        asp_id, (act->>'position')::int, act->>'title', act->>'type',
        act->>'unit', nullif(act->>'target', '')::numeric, (p->>'today')::date,
        nullif(act->'schedule', 'null'::jsonb));
    end loop;
  end loop;
  return m_id;
end $$;

-- ---------- daily notes ----------
create table public.daily_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mandalart_id uuid not null references public.mandalarts (id) on delete cascade,
  note_date date not null,
  body text not null default '' check (length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (mandalart_id, note_date)
);
create trigger daily_notes_touch before update on public.daily_notes
  for each row execute function public.touch_updated_at();
alter table public.daily_notes enable row level security;
create policy daily_notes_own on public.daily_notes for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.mandalarts m where m.id = mandalart_id and m.user_id = auth.uid()));

-- ---------- reminder ----------
alter table public.profiles
  add column reminder_time time not null default '21:00',
  add column reminded_on date;

-- One row per device that wants the reminder.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy push_subscriptions_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- A device belongs to whoever signed in on it last.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Belum masuk'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
    values (auth.uid(), p_endpoint, p_p256dh, p_auth);
end $$;
revoke execute on function public.save_push_subscription(text, text, text) from public, anon;

grant select, insert, update, delete on public.daily_notes, public.push_subscriptions to authenticated;
grant execute on function
  public.valid_schedule(jsonb),
  public.create_action(uuid, int, text, text, text, numeric, date, jsonb),
  public.set_schedule(uuid, jsonb, date),
  public.save_push_subscription(text, text, text) to authenticated;

-- The reminder sender (api/remind.js) reads with the server-side secret key.
grant usage on schema public to service_role;
grant select on public.profiles, public.mandalarts, public.aspects, public.actions,
  public.target_history, public.logs, public.push_subscriptions to service_role;
grant update on public.profiles to service_role;
grant delete on public.push_subscriptions to service_role;
