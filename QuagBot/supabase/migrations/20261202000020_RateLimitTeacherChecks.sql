alter table public.profiles
  add column if not exists warning_flag boolean not null default false,
  add column if not exists show_flag boolean not null default false,
  add column if not exists dates_till_reset int not null default 1 check (dates_till_reset >= 0),
  add column if not exists daily_limit int not null default 30 check (daily_limit >= 0),
  add column if not exists warning_threshold int not null default 3 check (warning_threshold >= 0),
  add column if not exists warningReset int not null default 1 check (warningReset >= 0),
  add column if not exists deadlock_flag boolean not null default false,
  add column if not exists automaticReset boolean not null default false;

  alter table public.profiles
  alter column remaining_messages set default 30,
  alter column warning_flag set default false,
  alter column show_flag set default false,
  alter column dates_till_reset set default 1,
  alter column daily_limit set default 30,
  alter column warning_threshold set default 3,
  alter column warningreset set default 1,
  alter column deadlock_flag set default true,
  alter column automaticreset set default false;