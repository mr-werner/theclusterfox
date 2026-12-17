-- BowlFox: ten-pin bowling games friends play together from one link. One
-- row per game night, keyed by the random code in its invite link, holding
-- the whole thing (players, frames, the last rolls, the chat) as a JSON
-- document. Only the site's server reads and writes it (api/apps/_bowl.js),
-- so no role outside the owner gets a grant, and row level security with no
-- policies keeps the Data API out. Additive only: no existing table changes.

create table if not exists public.bowl_games (
  code text primary key,
  state jsonb not null,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bowl_games enable row level security;
