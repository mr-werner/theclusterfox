-- PuttFox: mini golf rounds friends play together from one link. One row
-- per game, keyed by the random code in its invite link, holding the whole
-- thing (players, scores, where each ball lies, the last putts, the chat) as
-- a JSON document. Only the site's server reads and writes it
-- (api/apps/_putt.js), so no role outside the owner gets a grant, and row
-- level security with no policies keeps the Data API out. Additive only: no
-- existing table changes.

create table if not exists public.putt_games (
  code text primary key,
  state jsonb not null,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.putt_games enable row level security;
