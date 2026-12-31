import { createClient } from 'npm:@supabase/supabase-js@2'

interface ProductForSync {
  id: string
  retailer: string
  affiliate_url: string
  price_kes: number
  original_price_kes: number | null
}

interface RetailerPrice {
  priceKes: number
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-sync-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// Plug in an official PA-API or a licensed retailer API here. Do not scrape a
// retailer unless its current terms and API explicitly permit the use case.
async function fetchRetailerPrice(product: ProductForSync): Promise<RetailerPrice | null> {
  // Example future hooks:
  // if (product.retailer === 'Amazon') return fetchAmazonPaApiPrice(product)
  // if (product.retailer === 'Jumia') return fetchJumiaPartnerApiPrice(product)
  void product
  return null
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405)

  const syncToken = Deno.env.get('SYNC_PRICES_TOKEN')
  if (!syncToken || request.headers.get('x-sync-token') !== syncToken) {
    return json({ error: 'Unauthorized.' }, 401)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const usdToKes = Number(Deno.env.get('USD_TO_KES_RATE'))
  if (!supabaseUrl || !serviceRoleKey || !Number.isFinite(usdToKes) || usdToKes <= 0) {
    return json({ error: 'Missing Supabase service configuration or USD_TO_KES_RATE.' }, 500)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const body = (await request.json().catch(() => ({}))) as { productId?: string }
  let query = supabase
    .from('products')
    .select('id,retailer,affiliate_url,price_kes,original_price_kes')
  if (body.productId) query = query.eq('id', body.productId)
  const { data: products, error } = await query
  if (error) return json({ error: 'Could not load products.', details: error.message }, 500)

  const results: Array<{ id: string; status: string; message?: string }> = []
  for (const product of (products ?? []) as ProductForSync[]) {
    try {
      const latest = await fetchRetailerPrice(product)
      if (!latest || !Number.isFinite(latest.priceKes) || latest.priceKes <= 0) {
        results.push({
          id: product.id,
          status: 'skipped',
          message: 'No live retailer price adapter is configured.',
        })
        continue
      }
      const { error: updateError } = await supabase
        .from('products')
        .update({
          price_kes: latest.priceKes,
          price_usd: Number((latest.priceKes / usdToKes).toFixed(2)),
          last_price_checked_at: new Date().toISOString(),
        })
        .eq('id', product.id)
      if (updateError) throw updateError
      results.push({ id: product.id, status: 'updated' })
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unknown retailer price error.'
      // No update is issued in this branch, so a previous valid price remains intact.
      results.push({ id: product.id, status: 'failed', message })
    }
  }
  return json({ processed: results.length, results })
})
