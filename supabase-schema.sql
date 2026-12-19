-- 정투상도 퀘스트: 학생 제출 기록
-- 학생(익명)은 기록을 "추가"만 할 수 있고, 읽기는 선생님 계정만 할 수 있어요.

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

-- 표 접근 권한 (실제 허용 범위는 아래 보안 규칙이 정함)
grant usage on schema public to anon, authenticated;
grant insert on public.submissions to anon, authenticated;
grant select, delete on public.submissions to authenticated;

-- 학생: 추가만 가능 (읽기·수정·삭제 불가)
drop policy if exists "students can insert" on public.submissions;
create policy "students can insert" on public.submissions
  for insert to anon, authenticated with check (true);

-- 선생님: 지정한 이메일로 로그인한 계정만 읽기·삭제 가능
drop policy if exists "teacher can read" on public.submissions;
create policy "teacher can read" on public.submissions
  for select to authenticated using ((auth.jwt() ->> 'email') = '__TEACHER_EMAIL__');

drop policy if exists "teacher can delete" on public.submissions;
create policy "teacher can delete" on public.submissions
  for delete to authenticated using ((auth.jwt() ->> 'email') = '__TEACHER_EMAIL__');
