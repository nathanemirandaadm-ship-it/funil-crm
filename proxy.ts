import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Telas abertas sem login
const PUBLICAS = ['/login', '/cadastro', '/esqueci', '/auth/callback']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(toSet, headers) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v as string))
        },
      },
    },
  )

  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  const path = request.nextUrl.pathname
  const publica = PUBLICAS.some((p) => path === p || path.startsWith(p + '/'))

  const ir = (to: string) => {
    const url = request.nextUrl.clone()
    url.pathname = to
    url.search = ''
    if (to === '/mfa' && path !== '/' && !path.startsWith('/api')) url.searchParams.set('next', path)
    const r = NextResponse.redirect(url)
    response.cookies.getAll().forEach((c) => r.cookies.set(c))
    return r
  }

  if (!claims) {
    if (publica) return response
    if (path.startsWith('/api')) return NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 })
    return ir('/login')
  }

  // Logado, mas ainda sem o segundo fator nesta sessão
  if (claims.aal !== 'aal2') {
    if (path === '/mfa' || path === '/sair' || publica) return response
    if (path.startsWith('/api')) return NextResponse.json({ erro: 'Confirme o código do autenticador.' }, { status: 401 })
    return ir('/mfa')
  }

  if (path === '/login' || path === '/cadastro' || path === '/mfa') return ir('/')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2)$).*)'],
}
