-- 서주리 퇴임 작전 (새총 게임) 결과판 점수 기록
-- Supabase 대시보드 > SQL Editor 에서 실행하세요.

create table if not exists public.slingshot_scores (
  id bigint generated always as identity primary key,
  device_id text not null,
  nickname text not null check (char_length(nickname) between 1 and 12),
  score integer not null check (score >= 0 and score <= 100000),
  max_score integer not null check (max_score > 0),
  stages_cleared integer not null check (stages_cleared between 0 and 3),
  all_cleared boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists slingshot_scores_rank_idx
  on public.slingshot_scores(all_cleared desc, score desc, created_at asc);
create index if not exists slingshot_scores_device_id_idx
  on public.slingshot_scores(device_id);

alter table public.slingshot_scores enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on public.slingshot_scores to service_role;
grant usage, select on all sequences in schema public to service_role;
