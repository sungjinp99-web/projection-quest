-- 정투상도 퀘스트 · Supabase 설정 (여러 번 실행해도 안전해요)
-- 학생(익명): 기록 추가, 자기 학번 확인, 자기 진도 읽기만 가능
-- 관리자(아래 이메일로 로그인한 계정): 기록·명단·초기화 전부 관리

-- 관리자 이메일 ------------------------------------------------------------
create or replace function public.is_teacher() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'sungjinp99@naver.com'
$$;

-- 제출 기록 ----------------------------------------------------------------
create table if not exists public.submissions (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  client_at    timestamptz,
  student_no   text not null check (char_length(student_no) between 1 and 10),
  student_name text not null check (char_length(student_name) between 1 and 20),
  quest        int  not null check (quest between 1 and 30),
  quest_name   text check (char_length(quest_name) <= 40),
  view         text check (view in ('front', 'top', 'right')),
  kind         text not null check (kind in ('wrong', 'correct', 'reveal', 'clear')),
  fails        int  check (fails between 0 and 1000),
  stars        int  check (stars between 0 and 3)
);
create index if not exists submissions_student_idx on public.submissions (student_no, quest);
create index if not exists submissions_created_idx on public.submissions (created_at desc);
alter table public.submissions enable row level security;

-- 학생 명단 ----------------------------------------------------------------
create table if not exists public.roster (
  student_no   text primary key check (char_length(student_no) between 1 and 10),
  student_name text not null check (char_length(student_name) between 1 and 20),
  class_label  text check (char_length(class_label) <= 20),
  created_at   timestamptz not null default now()
);
alter table public.roster enable row level security;

-- 진도 초기화 기록 ----------------------------------------------------------
create table if not exists public.resets (
  id         bigint generated always as identity primary key,
  student_no text not null check (char_length(student_no) between 1 and 10),
  created_at timestamptz not null default now()
);
create index if not exists resets_student_idx on public.resets (student_no, created_at desc);
alter table public.resets enable row level security;

-- 표 접근 권한 (실제 허용 범위는 아래 규칙이 정함) ----------------------------
grant usage on schema public to anon, authenticated;
grant insert on public.submissions to anon, authenticated;
grant select, delete on public.submissions to authenticated;
grant select, insert, update, delete on public.roster to authenticated;
grant select, insert, delete on public.resets to authenticated;

-- 학생 확인: 명단이 비어 있으면 누구나, 아니면 학번+이름이 명단과 같아야 함
create or replace function public.student_ok(p_no text, p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.roster)
      or exists (select 1 from public.roster r where r.student_no = p_no and r.student_name = p_name)
$$;
grant execute on function public.student_ok(text, text) to anon, authenticated;

-- 학생 진도: 마지막 초기화 이후 통과한 퀘스트와 별
create or replace function public.student_progress(p_no text, p_name text) returns json
language sql stable security definer set search_path = public as $$
  with lr as (select max(created_at) as t from public.resets where student_no = p_no)
  select json_build_object(
    'ok', public.student_ok(p_no, p_name),
    'reset_at', (select t from lr),
    'clears', coalesce((
      select json_agg(json_build_object('quest', quest, 'stars', stars))
      from (
        select quest, max(stars) as stars
        from public.submissions s
        where s.student_no = p_no and s.student_name = p_name and s.kind = 'clear'
          and s.created_at > coalesce((select t from lr), '-infinity'::timestamptz)
        group by quest
      ) x), '[]'::json)
  )
$$;
grant execute on function public.student_progress(text, text) to anon, authenticated;

-- 규칙 ---------------------------------------------------------------------
drop policy if exists "students can insert" on public.submissions;
create policy "students can insert" on public.submissions
  for insert to anon, authenticated with check (public.student_ok(student_no, student_name));

drop policy if exists "teacher can read" on public.submissions;
create policy "teacher can read" on public.submissions
  for select to authenticated using (public.is_teacher());

drop policy if exists "teacher can delete" on public.submissions;
create policy "teacher can delete" on public.submissions
  for delete to authenticated using (public.is_teacher());

drop policy if exists "teacher manages roster" on public.roster;
create policy "teacher manages roster" on public.roster
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "teacher manages resets" on public.resets;
create policy "teacher manages resets" on public.resets
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
