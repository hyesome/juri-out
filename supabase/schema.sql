-- Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요.

create table if not exists public.signatures (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  message text not null check (char_length(message) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.signature_photos (
  id bigint generated always as identity primary key,
  signature_id bigint not null references public.signatures(id) on delete cascade,
  path text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists signature_photos_signature_id_idx on public.signature_photos(signature_id);

-- 모든 읽기·쓰기는 서버(service_role)를 통해서만 합니다.
-- RLS를 켜고 정책을 만들지 않으면 브라우저용 anon 키로는 아무것도 읽을 수 없습니다.
alter table public.signatures enable row level security;
alter table public.signature_photos enable row level security;

-- 비공개 저장소 버킷 (사진은 서명된 임시 링크로만 보여 줍니다)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false), ('face-parts', 'face-parts', false)
on conflict (id) do nothing;
