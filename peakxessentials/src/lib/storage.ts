import { requireSupabase } from './supabase'

export async function uploadMediaImage(file: File, folder: 'products' | 'blogs'): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
  const client = requireSupabase()
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const safeName = `${crypto.randomUUID()}.${extension}`
  const path = `${folder}/${safeName}`
  const { error } = await client.storage.from('media').upload(path, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  })
  if (error) throw error
  return client.storage.from('media').getPublicUrl(path).data.publicUrl
}
