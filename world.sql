create table public.mohalla_players (
 session_key text primary key,
 player_id uuid not null default gen_random_uuid(),
 world_id integer not null check(world_id>0),
 seat integer not null check(seat between 1 and 4),
 profile jsonb not null,
 seen timestamptz not null,
 unique(world_id,seat)
);
alter table public.mohalla_players enable row level security;
revoke all on public.mohalla_players from public,anon,authenticated;
grant select,insert,update,delete on public.mohalla_players to service_role;

-- Only new arrivals contend on the allocator. Existing players update independent rows.
create or replace function public.mohalla_sync(k text, p jsonb, leaving boolean)
returns jsonb language plpgsql set search_path='' as $$
declare
 w integer;
 slot integer;
 who uuid;
 expiry timestamptz:=clock_timestamp()-interval '18 seconds';
begin
 if leaving then
  delete from public.mohalla_players where session_key=k;
  return '{}'::jsonb;
 end if;
 update public.mohalla_players set profile=p,seen=clock_timestamp()
 where session_key=k and seen>expiry returning world_id,player_id into w,who;
 if not found then
  perform pg_advisory_xact_lock(55140823);
  delete from public.mohalla_players where seen<=expiry;
  select world_id,player_id into w,who from public.mohalla_players where session_key=k;
  if not found then
   select n into w from generate_series(1,1+(select count(*)::integer/4 from public.mohalla_players)) n
   where (select count(*) from public.mohalla_players where world_id=n)<4 order by n limit 1;
   select n into slot from generate_series(1,4) n
   where not exists(select 1 from public.mohalla_players where world_id=w and seat=n) order by n limit 1;
   insert into public.mohalla_players(session_key,world_id,seat,profile,seen)
   values(k,w,slot,p,clock_timestamp()) returning player_id into who;
  end if;
 end if;
 return (select jsonb_build_object('world',w,'count',count(*),'id',who,
  'peers',coalesce(jsonb_agg(profile||jsonb_build_object('id',player_id))
    filter(where player_id<>who and abs((profile->>'x')::numeric-(p->>'x')::numeric)<35
      and abs((profile->>'z')::numeric-(p->>'z')::numeric)<35),'[]'::jsonb))
  from public.mohalla_players where world_id=w and seen>expiry);
end $$;
revoke execute on function public.mohalla_sync(text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.mohalla_sync(text,jsonb,boolean) to service_role;
