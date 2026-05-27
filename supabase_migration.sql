-- ============================================================
-- Innovatum LMS — Full Supabase Migration
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. courses: add missing columns
alter table public.courses
  add column if not exists instructor_id uuid references public.profiles(id) on delete set null,
  add column if not exists modules jsonb not null default '[]'::jsonb;

-- 2. enrollments
create table if not exists public.enrollments (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id  uuid not null references public.courses(id) on delete cascade,
  progress   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 3. quizzes
create table if not exists public.quizzes (
  id             uuid primary key default gen_random_uuid(),
  course_id      uuid not null references public.courses(id) on delete cascade,
  question       text not null,
  options        jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  created_at     timestamptz not null default now()
);

-- 4. careers
create table if not exists public.careers (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  company     text not null,
  location    text not null default 'Remote',
  type        text not null default 'Full-time',
  field       text not null default '',
  salary      text not null default '',
  description text not null default '',
  apply_link  text not null default '',
  deadline    text not null default '',
  openings    integer not null default 1,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- 5. interview_questions
create table if not exists public.interview_questions (
  id         uuid primary key default gen_random_uuid(),
  question   text not null,
  answer     text not null,
  difficulty text not null default 'Medium',
  category   text not null default '',
  tags       jsonb not null default '[]'::jsonb,
  course_id  uuid references public.courses(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. email_otps
create table if not exists public.email_otps (
  email        text primary key,
  otp_hash     text not null,
  expires_at   timestamptz not null,
  verified_at  timestamptz,
  attempts     integer not null default 0,
  last_sent_at timestamptz not null default now()
);

-- 7. RLS: disable on all tables (server uses service role key — RLS not needed)
alter table public.courses disable row level security;
alter table public.profiles disable row level security;
alter table public.enrollments disable row level security;
alter table public.quizzes disable row level security;
alter table public.careers disable row level security;
alter table public.interview_questions disable row level security;
alter table public.email_otps disable row level security;
alter table public.workshops disable row level security;
