-- Store admin access is controlled only by membership in this table.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;
grant select on public.admin_users to authenticated;
drop policy if exists "Admins can check own membership" on public.admin_users;
create policy "Admins can check own membership" on public.admin_users
  for select to authenticated using (auth.uid() = user_id);

-- Review fields needed for moderation and public attribution.
alter table public.reviews add column if not exists author_name text not null default 'Guest';
alter table public.reviews add column if not exists is_approved boolean not null default false;
alter table public.reviews alter column user_id drop not null;
alter table public.reviews drop constraint if exists reviews_user_id_product_id_key;
create unique index if not exists reviews_user_product_unique on public.reviews (user_id, product_id) where user_id is not null;
alter table public.reviews drop constraint if exists reviews_comment_check;
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'reviews_author_name_check'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_author_name_check
      check (char_length(trim(author_name)) between 1 and 100);
  end if;
end;
$$;

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email)) and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.subscribers enable row level security;
grant insert on public.subscribers to anon, authenticated;
grant select, update, delete on public.subscribers to authenticated;
drop policy if exists "Anyone can subscribe" on public.subscribers;
create policy "Anyone can subscribe" on public.subscribers for insert to anon, authenticated
  with check (is_active = true);
drop policy if exists "Store admins manage subscribers" on public.subscribers;
create policy "Store admins manage subscribers" on public.subscribers for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Remove metadata-based admin policies so the explicit admin_users allowlist is authoritative.
drop policy if exists "Admins manage products" on public.products;
drop policy if exists "Admins manage blogs" on public.blogs;
drop policy if exists "Anyone can read published blogs" on public.blogs;
drop policy if exists "Public reads published blogs" on public.blogs;
create policy "Public reads published blogs" on public.blogs for select to anon, authenticated
  using (is_published);
drop policy if exists "Store admins manage products" on public.products;
create policy "Store admins manage products" on public.products for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));
drop policy if exists "Store admins manage blogs" on public.blogs;
create policy "Store admins manage blogs" on public.blogs for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Anyone can read reviews" on public.reviews;
drop policy if exists "Users add own reviews" on public.reviews;
drop policy if exists "Users update own reviews" on public.reviews;
drop policy if exists "Users delete own reviews" on public.reviews;
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews" on public.reviews for select to anon, authenticated
  using (is_approved or (auth.uid() is not null and auth.uid() = user_id));
drop policy if exists "Signed-in users submit pending reviews" on public.reviews;
create policy "Signed-in users submit pending reviews" on public.reviews for insert to authenticated
  with check (auth.uid() = user_id and is_approved = false);
drop policy if exists "Users update own pending reviews" on public.reviews;
create policy "Users update own pending reviews" on public.reviews for update to authenticated
  using (auth.uid() = user_id and is_approved = false)
  with check (auth.uid() = user_id and is_approved = false);
drop policy if exists "Users delete own reviews" on public.reviews;
create policy "Users delete own reviews" on public.reviews for delete to authenticated
  using (auth.uid() = user_id and is_approved = false);
drop policy if exists "Store admins manage reviews" on public.reviews;
create policy "Store admins manage reviews" on public.reviews for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins manage media" on storage.objects;
drop policy if exists "Store admins manage media folders" on storage.objects;
create policy "Store admins manage media folders" on storage.objects for all to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] in ('products', 'blogs')
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  )
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] in ('products', 'blogs')
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  );

-- After the first admin has signed up, run this with their auth.users UUID:
-- insert into public.admin_users (user_id) values ('YOUR_USER_UUID_HERE');
