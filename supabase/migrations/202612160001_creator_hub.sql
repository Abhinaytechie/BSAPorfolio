create extension if not exists pgcrypto;

create table if not exists public.creator_items (
  id text primary key default gen_random_uuid()::text,
  owner_email text not null default 'bbsabhinaywork@gmail.com',
  title text not null,
  description text not null,
  price text not null default '',
  image text not null default '',
  url text not null,
  type text not null check (type in ('Product', 'Free', 'Service', 'Content')),
  hidden boolean not null default false,
  featured boolean not null default false,
  click_count bigint not null default 0 check (click_count >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint creator_items_paid_no_drive check (
    type <> 'Product' or url !~* '^https://(drive|docs)\.google\.com/'
  )
);

create table if not exists public.creator_questions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null,
  question text not null check (char_length(question) between 1 and 3000),
  created_at timestamptz not null default now()
);

alter table public.creator_items enable row level security;
alter table public.creator_questions enable row level security;

drop policy if exists "Public can view visible creator items" on public.creator_items;
create policy "Public can view visible creator items" on public.creator_items
  for select to anon, authenticated using (not hidden);

drop policy if exists "Owner can view all creator items" on public.creator_items;
create policy "Owner can view all creator items" on public.creator_items
  for select to anon, authenticated using (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
  );

drop policy if exists "Owner can add creator items" on public.creator_items;
create policy "Owner can add creator items" on public.creator_items
  for insert to anon, authenticated with check (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
    and lower(owner_email) = lower(auth.jwt() ->> 'email')
  );

drop policy if exists "Owner can edit creator items" on public.creator_items;
create policy "Owner can edit creator items" on public.creator_items
  for update to anon, authenticated using (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
    and lower(owner_email) = lower(auth.jwt() ->> 'email')
  ) with check (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
    and lower(owner_email) = lower(auth.jwt() ->> 'email')
  );

drop policy if exists "Owner can delete creator items" on public.creator_items;
create policy "Owner can delete creator items" on public.creator_items
  for delete to anon, authenticated using (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
    and lower(owner_email) = lower(auth.jwt() ->> 'email')
  );

drop policy if exists "Anyone can submit a student question" on public.creator_questions;
create policy "Anyone can submit a student question" on public.creator_questions
  for insert to anon, authenticated with check (
    char_length(name) between 1 and 120 and char_length(question) between 1 and 3000
  );

drop policy if exists "Owner can read student questions" on public.creator_questions;
create policy "Owner can read student questions" on public.creator_questions
  for select to anon, authenticated using (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
  );

drop policy if exists "Owner can delete student questions" on public.creator_questions;
create policy "Owner can delete student questions" on public.creator_questions
  for delete to anon, authenticated using (
    lower(auth.jwt() ->> 'email') = 'bbsabhinaywork@gmail.com'
    and auth.jwt() ->> 'email_verified' = 'true'
    and auth.jwt() -> 'firebase' ->> 'sign_in_provider' = 'google.com'
  );

create or replace function public.increment_creator_item_click(item_id text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.creator_items
  set click_count = click_count + 1
  where id = item_id and hidden = false;
$$;

revoke all on function public.increment_creator_item_click(text) from public;
grant execute on function public.increment_creator_item_click(text) to anon, authenticated;

grant select, insert, update, delete on public.creator_items to anon, authenticated;
grant select, insert, delete on public.creator_questions to anon, authenticated;

insert into public.creator_items (id, title, description, price, image, url, type, featured, sort_order)
values
  ('starter-kit', 'The Placement Prep Kit', 'A practical, no-fluff roadmap to help you feel ready for your next opportunity.', '₹299', 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85', 'https://topmate.io/', 'Product', true, 0),
  ('ai-notes', 'AI & Tech Notes', 'My curated notes, tools and resources for learning what matters.', 'Free', 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=85', 'https://drive.google.com/', 'Free', false, 1),
  ('career-chat', 'Career clarity call', 'A focused 30-minute conversation about your next step in tech.', '₹499 / 30 min', 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=85', 'https://topmate.io/', 'Service', false, 2),
  ('creator-notes', 'Building in public', 'Short lessons, honest experiments, and ideas from my creator journey.', 'Watch', 'https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=900&q=85', 'https://www.instagram.com/abhinaydecoded/', 'Content', false, 3)
on conflict (id) do nothing;
