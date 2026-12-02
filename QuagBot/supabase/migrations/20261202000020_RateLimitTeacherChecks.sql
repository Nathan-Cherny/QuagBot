alter table public.profiles
  add column if not exists warning_flag boolean not null default false,
  add column if not exists dates_till_reset int not null default 0 check (dates_till_reset >= 0),
  add column if not exists daily_limit int not null default 0 check (daily_limit >= 0),
  add column if not exists warning_threshold int not null default 0 check (warning_threshold >= 0),
  add column if not exists warningReset int not null default 0 check (warningReset >= 0),
  add column if not exists deadlock_flag boolean not null default false,
  add column if not exists automaticReset boolean not null default false;