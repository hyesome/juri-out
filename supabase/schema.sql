-- Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요.

create table if not exists public.signatures (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  message text not null check (char_length(message) between 1 and 500),
  device_id text, -- 기기별 익명 ID (같은 기기에서 쓴 글 구분)
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- 작성자 구분: 기기별 익명 ID (로그인 없음). 이미 테이블을 만든 경우를 위한 추가 (여러 번 실행해도 안전)
alter table public.signatures add column if not exists device_id text;
create index if not exists signatures_device_id_idx on public.signatures(device_id);
-- 글 비밀번호 (수정·삭제할 때 확인). scrypt 해시만 저장
alter table public.signatures add column if not exists password_hash text;

-- 기기별 닉네임 (첫 방문 때 정함). 관리자 확인용
create table if not exists public.devices (
  device_id text primary key,
  nickname text not null check (char_length(nickname) between 1 and 12),
  updated_at timestamptz not null default now()
);
alter table public.devices enable row level security;

-- 얼굴 조각의 한글 이름 (저장소 파일 이름은 로마자: eyes/honggildong--1a2b3c4d.png)
create table if not exists public.face_parts (
  path text primary key,
  kind text not null check (kind in ('eyes', 'nose', 'mouth')),
  name text not null check (char_length(name) between 1 and 20),
  device_id text not null,
  updated_at timestamptz not null default now()
);
alter table public.face_parts enable row level security;

-- 관리자용 (SQL Editor 에서): 같은 기기에서 쓴 촉구문 묶어 보기
drop view if exists public.signature_authors;
create or replace view public.signature_authors with (security_invoker = true) as
  select s.device_id, d.nickname, count(*) as signatures, array_agg(s.name order by s.created_at) as names,
         min(s.created_at) as first_at, max(s.created_at) as last_at
  from public.signatures s left join public.devices d on d.device_id = s.device_id
  group by s.device_id, d.nickname;
revoke all on public.signature_authors from anon, authenticated;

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

-- 얘야 얼굴이 왜그러니 모음집: 완성한 얼굴 (이미지는 photos 버킷 face/ 아래)
create table if not exists public.faces (
  id bigint generated always as identity primary key,
  nickname text not null check (char_length(nickname) between 1 and 12),
  path text not null,
  device_id text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists faces_device_id_idx on public.faces(device_id);
alter table public.faces enable row level security;

-- 웃겨요(♥): 기기마다 얼굴 하나에 한 번
create table if not exists public.face_likes (
  face_id bigint not null references public.faces(id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  primary key (face_id, device_id)
);
alter table public.face_likes enable row level security;

-- 새 Supabase 프로젝트는 SQL로 만든 테이블을 API 역할에 자동으로 열어주지 않습니다.
-- 서버(service_role)에만 권한을 줍니다. anon(브라우저 키)에는 주지 않습니다.
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.signatures, public.signature_photos, public.devices, public.faces, public.face_likes
  to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 비공개 저장소 버킷 (사진은 서명된 임시 링크로만 보여 줍니다)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false), ('face-parts', 'face-parts', false)
on conflict (id) do nothing;
