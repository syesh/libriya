-- Libriya Cloud Shelf Schema (Supabase PostgreSQL + Strict Row Level Security)
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.reading_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  cfi_location text not null default '',
  progress_percent double precision not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  finished boolean not null default false,
  title text not null default '',
  author text not null default '',
  cover_url text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

alter table public.reading_progress enable row level security;

drop policy if exists "Users can view their own reading progress" on public.reading_progress;
create policy "Users can view their own reading progress"
  on public.reading_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own reading progress" on public.reading_progress;
create policy "Users can insert their own reading progress"
  on public.reading_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own reading progress" on public.reading_progress;
create policy "Users can update their own reading progress"
  on public.reading_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own reading progress" on public.reading_progress;
create policy "Users can delete their own reading progress"
  on public.reading_progress
  for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_reading_progress_user_updated
  on public.reading_progress (user_id, updated_at desc);

create table if not exists public.bookmarked_books (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  title text not null default '',
  author text not null default '',
  cover_url text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

alter table public.bookmarked_books enable row level security;

drop policy if exists "Users can view their own bookmarked books" on public.bookmarked_books;
create policy "Users can view their own bookmarked books"
  on public.bookmarked_books
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own bookmarked books" on public.bookmarked_books;
create policy "Users can insert their own bookmarked books"
  on public.bookmarked_books
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own bookmarked books" on public.bookmarked_books;
create policy "Users can update their own bookmarked books"
  on public.bookmarked_books
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own bookmarked books" on public.bookmarked_books;
create policy "Users can delete their own bookmarked books"
  on public.bookmarked_books
  for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_bookmarked_books_user_created
  on public.bookmarked_books (user_id, created_at desc);
