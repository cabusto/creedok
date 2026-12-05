create table if not exists athletes (
  id bigint primary key,            -- Strava athlete ID
  access_token text not null,
  refresh_token text not null,
  expires_at bigint not null,       -- unix seconds
  created_at timestamptz not null default now(),
  next_name integer not null default 0, -- line within SONGS[song] for this athlete's next rename
  song integer not null default 0,      -- index into SONGS; picked at random when a song runs out
  keep_other_names boolean not null default false, -- move names other apps set into the description
  refresh_lock_at timestamptz               -- one token refresh at a time; cleared once the new tokens are saved
);

-- Existing databases:
alter table athletes add column if not exists next_name integer not null default 0;
alter table athletes add column if not exists keep_other_names boolean not null default false;
alter table athletes add column if not exists song integer not null default 0;
alter table athletes add column if not exists refresh_lock_at timestamptz;
