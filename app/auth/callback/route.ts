import { NextResponse } from 'next/server'
import { destinoSeguro } from '@/lib/destino'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const destino = destinoSeguro(url.searchParams.get('next'))
  if (code) {
    const sb = await createClient()
    const { error } = await sb.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(destino, url.origin))
  }
  return NextResponse.redirect(new URL('/login', url.origin))
}
