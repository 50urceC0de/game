create table public.nostalgia_rooms (
 code text primary key, revision integer not null, state jsonb not null,
 created_at timestamptz default now()
);
alter table public.nostalgia_rooms enable row level security;
revoke all on public.nostalgia_rooms from anon, authenticated;
grant select,insert,update,delete on public.nostalgia_rooms to service_role;
