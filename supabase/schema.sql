create extension if not exists "pgcrypto";

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  homeroom_teacher text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  full_name text not null,
  email text not null unique,
  role text not null check (role in ('admin', 'teacher', 'secretary', 'student')),
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  full_name text not null,
  nis text unique,
  nisn text unique,
  whatsapp_number text,
  guardian_number text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  attendance_date date not null default current_date,
  status text not null check (status in ('present', 'sick', 'permit', 'absent')),
  note text,
  source text not null default 'dashboard',
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  subject text not null,
  due_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'closed', 'archived')),
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  submitted_at timestamptz,
  status text not null default 'missing' check (status in ('submitted', 'missing', 'late')),
  note text,
  unique (task_id, student_id)
);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  schedule_date date,
  day_of_week int check (day_of_week between 1 and 7),
  starts_at time not null,
  ends_at time,
  subject text not null,
  teacher text,
  block_label text,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'twilio',
  provider_message_id text,
  direction text not null check (direction in ('inbound', 'outbound')),
  from_number text,
  to_number text,
  body text not null,
  class_id uuid references public.classes(id) on delete set null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_actions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.messages(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  intent text not null,
  confidence numeric(4,3) not null default 0,
  status text not null check (status in ('queued', 'done', 'needs_approval', 'failed')),
  tool_name text,
  input jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes(id) on delete set null,
  channel text not null default 'whatsapp',
  recipient text not null,
  body text not null,
  status text not null default 'queued',
  provider_message_id text,
  created_at timestamptz not null default now()
);

alter table public.classes enable row level security;
alter table public.app_users enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;
alter table public.tasks enable row level security;
alter table public.task_submissions enable row level security;
alter table public.schedules enable row level security;
alter table public.messages enable row level security;
alter table public.agent_actions enable row level security;
alter table public.notification_logs enable row level security;

create policy "authenticated read classes" on public.classes for select to authenticated using (true);
create policy "authenticated read app users" on public.app_users for select to authenticated using (true);
create policy "authenticated read students" on public.students for select to authenticated using (true);
create policy "authenticated read attendance" on public.attendance for select to authenticated using (true);
create policy "authenticated read tasks" on public.tasks for select to authenticated using (true);
create policy "authenticated read task submissions" on public.task_submissions for select to authenticated using (true);
create policy "authenticated read schedules" on public.schedules for select to authenticated using (true);

insert into public.classes (name, homeroom_teacher)
values ('XI SIJA 2', 'Bu Eska Rini Mursiti, S.Si')
on conflict (name) do update set homeroom_teacher = excluded.homeroom_teacher;
