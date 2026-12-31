# Supabase setup

## 1. Create and configure a project

1. Create a Supabase project and open its SQL Editor.
2. Run `supabase/migrations/202612310001_initial_schema.sql` once.
3. Run `supabase/migrations/202612310002_admin_dashboard.sql` after the initial schema. It adds the explicit admin allowlist and newsletter subscribers table.
4. In **Project Settings → API**, copy the Project URL and publishable/anon browser key into a root `.env.local` file:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   VITE_ADMIN_PATH=/studio-pxe-manage
   ```

5. Restart Vite after creating or changing `.env.local` (`npm run dev`). Never put a Supabase secret/service-role key in a `VITE_` variable.
6. The first migration creates the public `media` bucket; the second restricts media writes to `admin_users`. Upload paths are `products/<uuid>.<ext>` or `blogs/<uuid>.<ext>`.

## 2. Auth configuration

- In **Authentication → Providers**, enable Email. Configure confirmation and redirect URLs for `http://localhost:5173/**` as appropriate.
- Enable Google in the same page and enter the Google OAuth client ID and secret. Add the Supabase callback URL shown by the dashboard to the Google OAuth client's authorized redirect URIs. Add `http://localhost:5173` to Supabase's allowed redirect URLs.
- Sign up your own email account through the Supabase Auth dashboard or the email sign-in form at your configured hidden route. Copy the user's UUID from **Authentication → Users**, then run the commented `insert into public.admin_users` statement at the bottom of migration 2 with that UUID. Do not grant access using user-editable profile metadata.
- `src/lib/auth.ts` exports email sign-up/sign-in, Google sign-in, and sign-out helpers.

## 3. Price sync Edge Function

The adapter intentionally returns `null` until a retailer API is connected. A skipped or failed fetch never updates product prices. Configure the secrets in the Supabase project (or local function `.env`):

```sh
supabase secrets set SYNC_PRICES_TOKEN="a-long-random-secret" USD_TO_KES_RATE="130"
```

Deploy with the Supabase CLI:

```sh
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy sync-prices --no-verify-jwt
```

Invoke manually (replace the values):

```sh
curl -X POST "https://your-project-ref.supabase.co/functions/v1/sync-prices" \
  -H "Content-Type: application/json" \
  -H "x-sync-token: a-long-random-secret" \
  -d '{}'
```

To sync one UUID, pass `{"productId":"..."}`. The function uses the server-side `SUPABASE_SERVICE_ROLE_KEY` available in the Edge Function environment. Never expose it to the browser. Implement the official/licensed Amazon PA-API and Jumia partner API adapters inside `fetchRetailerPrice` before enabling a schedule. Do not add a cron schedule while the adapter returns `null`.

For a schedule, use **Integrations → Cron** to invoke the deployed function, or configure `pg_cron` + `pg_net` and store the function URL/token in Supabase Vault. Schedule a low-frequency job that suits each retailer's API quota. The `discount_percent` column is generated from `price_kes` and `original_price_kes`, so PostgreSQL recalculates it automatically when price changes.

## 4. Frontend integration

Installed dependency: `@supabase/supabase-js`. The client lives in `src/lib/supabase.ts`; services are in `src/services/api.ts`; storage upload is in `src/lib/storage.ts`.

The existing Home, Collection, and Product Detail pages request Supabase rows when environment variables exist. Until the query succeeds, the current local sample catalog remains visible. `getProductBySlug(slug)` returns the product together with same-category related products. Wishlist/review functions require a signed-in user and are protected again by RLS.

Available helpers: `getProducts({ category, search })`, `getProductBySlug(slug)`, `getBlogs()`, `getBlogBySlug(slug)`, `toggleWishlist(productId)`, `getUserWishlist()`, `getProductReviews(productId)`, `submitReview(productId, rating, comment)`, and `uploadMediaImage(file, 'products' | 'blogs')`.

## 5. Local checklist

1. Apply migrations 1 and 2 in order and confirm the product/blog seed appears in Table Editor.
2. Set `.env.local` including `VITE_ADMIN_PATH`, then restart Vite.
3. Visit `http://localhost:5173`, browse products and the Journal, and try the public newsletter signup.
4. Create an email/password user and confirm ordinary signed-in users still cannot write products, blogs, or subscriber rows.
5. Insert only your account UUID into `public.admin_users`, sign in at the configured hidden path, and verify all four tabs work. Visit that path signed out and as a regular user to confirm the guard shows the generic 404 to signed-in non-admins.
6. Configure Google OAuth callback URLs, then test `signInWithGoogle` from your chosen account if you enable it elsewhere in the site.
7. Deploy `sync-prices`; before adding a retailer adapter, invoke it and confirm rows are reported as skipped and stored prices remain unchanged.
8. Upload an image via `uploadMediaImage` while signed in as admin and verify the returned public URL loads.

## Notes

- `price_usd` is stored separately from KES and currently seeded as an example. The price function uses `USD_TO_KES_RATE`; supply a current rate from a trusted source before production syncs.
- Reviews are public and one review per user/product is enforced by a unique constraint. `submitReview` uses upsert, so a user can edit their review through the same helper.
- Blog markdown is stored as source text. Render it with a Markdown renderer in a future blog page; do not inject raw HTML without sanitization.
- Seed affiliate URLs are examples. Replace them with your approved affiliate links before launch.
