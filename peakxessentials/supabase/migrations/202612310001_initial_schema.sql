-- Peak & Essentials initial schema. Safe to re-run in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  subtitle text,
  category text not null,
  retailer text not null,
  affiliate_url text not null,
  price_kes numeric(12,2) not null check (price_kes >= 0),
  original_price_kes numeric(12,2) check (original_price_kes is null or original_price_kes >= price_kes),
  price_usd numeric(12,2) check (price_usd is null or price_usd >= 0),
  discount_percent integer generated always as (
    case when original_price_kes > 0 then round((1 - price_kes / original_price_kes) * 100)::integer else 0 end
  ) stored,
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  description text not null,
  tags text[] not null default '{}',
  image_urls text[] not null default '{}',
  is_featured boolean not null default false,
  last_price_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_featured_created_idx on public.products (is_featured desc, created_at desc);
create index if not exists products_tags_idx on public.products using gin (tags);

create table if not exists public.blogs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug = lower(slug) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text not null,
  content text not null,
  cover_image text,
  author text not null default 'Peak & Essentials',
  related_product_ids uuid[] not null default '{}',
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_blog_has_date check (not is_published or published_at is not null)
);
create index if not exists blogs_publication_idx on public.blogs (published_at desc) where is_published;

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index if not exists wishlists_user_idx on public.wishlists (user_id, created_at desc);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index if not exists reviews_product_created_idx on public.reviews (product_id, created_at desc);

-- Direct-sales tables are intentionally staged for a later migration.
-- create table public.orders (
--   id uuid primary key default gen_random_uuid(),
--   user_id uuid not null references auth.users(id),
--   status text not null default 'pending' check (status in ('pending','paid','fulfilled','cancelled','refunded')),
--   total_amount numeric(12,2) not null check (total_amount >= 0),
--   currency text not null check (currency in ('KES','USD')),
--   payment_reference text,
--   created_at timestamptz not null default now()
-- );
-- create table public.order_items (
--   id uuid primary key default gen_random_uuid(),
--   order_id uuid not null references public.orders(id) on delete cascade,
--   product_id uuid references public.products(id) on delete set null,
--   product_title text not null,
--   quantity integer not null check (quantity > 0),
--   unit_price numeric(12,2) not null check (unit_price >= 0),
--   currency text not null check (currency in ('KES','USD'))
-- );

alter table public.products enable row level security;
alter table public.blogs enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;

grant select on public.products, public.blogs, public.reviews to anon, authenticated;
grant insert, update, delete on public.products, public.blogs to authenticated;
grant select, insert, delete on public.wishlists to authenticated;
grant insert, update, delete on public.reviews to authenticated;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products" on public.products for select to anon, authenticated using (true);
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Anyone can read published blogs" on public.blogs;
create policy "Anyone can read published blogs" on public.blogs for select to anon, authenticated
  using (is_published or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins manage blogs" on public.blogs;
create policy "Admins manage blogs" on public.blogs for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Users read own wishlist" on public.wishlists;
create policy "Users read own wishlist" on public.wishlists for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users add own wishlist" on public.wishlists;
create policy "Users add own wishlist" on public.wishlists for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users remove own wishlist" on public.wishlists;
create policy "Users remove own wishlist" on public.wishlists for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Anyone can read reviews" on public.reviews;
create policy "Anyone can read reviews" on public.reviews for select to anon, authenticated using (true);
drop policy if exists "Users add own reviews" on public.reviews;
create policy "Users add own reviews" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own reviews" on public.reviews;
create policy "Users update own reviews" on public.reviews for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own reviews" on public.reviews;
create policy "Users delete own reviews" on public.reviews for delete to authenticated using (auth.uid() = user_id);

-- Public image reads; only users with admin app_metadata can change media.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = excluded.public;
drop policy if exists "Public can read media" on storage.objects;
create policy "Public can read media" on storage.objects for select to anon, authenticated using (bucket_id = 'media');
drop policy if exists "Admins manage media" on storage.objects;
create policy "Admins manage media" on storage.objects for all to authenticated
  using (bucket_id = 'media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Seed rows (upserts keep repeat execution safe).
insert into public.products (slug,title,subtitle,category,retailer,affiliate_url,price_kes,original_price_kes,price_usd,rating,review_count,description,tags,image_urls,is_featured)
values
('studio-wireless-headphones','Studio Wireless Headphones','Thoughtful sound, wherever the day takes you.','Electronics','Amazon','https://www.amazon.com/s?k=wireless+headphones',8499,11200,65.38,4.8,214,'Comfortable over-ear headphones with balanced everyday sound, fold-flat portability, and intuitive controls.','{Audio,Wireless,Everyday}','{https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85,https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=85}',true),
('pocket-bluetooth-speaker','Pocket Bluetooth Speaker','Bring your soundtrack along for the ride.','Electronics','Jumia','https://www.jumia.co.ke/catalog/?q=bluetooth+speaker',5290,6990,40.69,4.6,178,'Portable speaker with clear room-filling sound and a durable take-anywhere build.','{Audio,Portable,Travel}','{https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85,https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=85}',true)
on conflict (slug) do update set title=excluded.title, subtitle=excluded.subtitle, category=excluded.category, retailer=excluded.retailer, affiliate_url=excluded.affiliate_url, price_kes=excluded.price_kes, original_price_kes=excluded.original_price_kes, price_usd=excluded.price_usd, rating=excluded.rating, review_count=excluded.review_count, description=excluded.description, tags=excluded.tags, image_urls=excluded.image_urls, is_featured=excluded.is_featured;

insert into public.blogs (slug,title,excerpt,content,cover_image,author,related_product_ids,is_published,published_at)
select 'a-slower-start-to-the-day','A Slower Start to the Day','A few small rituals that make an ordinary morning feel a little more considered.','# A slower start\n\nGood mornings are rarely about doing more. A favourite mug, a considered playlist, and a little room to breathe can make a familiar routine feel special.\n\nWe look for useful, lovely objects that earn their place in everyday rituals.','https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85','Peak & Essentials',array(select id from public.products where slug='pocket-bluetooth-speaker'),true,now()
where not exists (select 1 from public.blogs where slug='a-slower-start-to-the-day');
