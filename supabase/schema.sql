create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  fen text not null,
  pgn text not null default '',
  history jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active', 'checkmate', 'stalemate', 'draw')),
  player_color text not null check (player_color in ('white', 'black')),
  agent_color text not null check (agent_color in ('white', 'black')),
  agent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  role text not null check (role in ('user', 'agent')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_game_id_created_at_idx
  on public.messages (game_id, created_at);

alter table public.games enable row level security;
alter table public.messages enable row level security;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists games_set_updated_at on public.games;
create trigger games_set_updated_at
before update on public.games
for each row execute function public.set_updated_at();
