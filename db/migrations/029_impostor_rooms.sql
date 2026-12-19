-- The Impostor Answer: live party game rooms. One row per room, keyed by its
-- six-character room code, holding the whole game (players, settings, the
-- round, the questions each phone was dealt, votes, scores) as a JSON
-- document. Only the site's server reads and writes it
-- (api/apps/_impostor.js), so no role outside the owner gets a grant, and row
-- level security with no policies keeps the Data API out. Rooms idle for two
-- days are cleared when a new room is made. Additive only: no existing table
-- changes.

create table if not exists public.impostor_rooms (
  code text primary key,
  state jsonb not null,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.impostor_rooms enable row level security;
