import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const maxDuration = 120

const OPENAI = 'https://api.openai.com/v1/responses'

function textoDe(r: any): string {
  if (typeof r?.output_text === 'string') return r.output_text
  return (r?.output ?? [])
    .filter((o: any) => o.type === 'message')
    .flatMap((o: any) => o.content ?? [])
    .filter((c: any) => c.type === 'output_text')
    .map((c: any) => c.text)
    .join('')
}

function jsonDe(t: string): unknown {
  const limpo = t.replace(/```(?:json)?/g, '').trim()
  try { return JSON.parse(limpo) } catch {}
  const a = limpo.indexOf('{'), b = limpo.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(limpo.slice(a, b + 1)) } catch {} }
  return null
}

export async function POST(req: Request) {
  // Só quem passou pelo 2FA e faz parte da equipe usa a IA
  const sb = await createClient()
  const { data } = await sb.auth.getClaims()
  if (data?.claims?.aal !== 'aal2') return Response.json({ erro: 'Não autorizado' }, { status: 401 })
  const { data: membro } = await sb.from('membros').select('id').eq('id', data.claims.sub).maybeSingle()
  if (!membro) return Response.json({ erro: 'Não autorizado' }, { status: 403 })

  const key = process.env.OPENAI_API_KEY
  if (!key) return Response.json({ erro: 'Falta configurar OPENAI_API_KEY na Vercel.' }, { status: 500 })

  const { mode, prompt, webSearch } = await req.json().catch(() => ({}))
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 60000) {
    return Response.json({ erro: 'Pedido inválido' }, { status: 400 })
  }

  const body: Record<string, unknown> = {
    model: process.env.OPENAI_MODEL || 'gpt-6.1-terra',
    input: prompt,
    store: false,
  }
  if (webSearch) body.tools = [{ type: 'web_search' }]
  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' }

  if (mode === 'json') {
    const r = await fetch(OPENAI, { method: 'POST', headers, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) return Response.json({ erro: j?.error?.message || 'Erro na OpenAI' }, { status: 502 })
    const parsed = jsonDe(textoDe(j))
    if (!parsed) return Response.json({ erro: 'A IA não devolveu um JSON válido. Tente de novo.' }, { status: 502 })
    return Response.json(parsed)
  }

  // Texto em streaming
  const r = await fetch(OPENAI, { method: 'POST', headers, body: JSON.stringify({ ...body, stream: true }) })
  if (!r.ok || !r.body) {
    const j = await r.json().catch(() => ({}))
    return Response.json({ erro: j?.error?.message || 'Erro na OpenAI' }, { status: 502 })
  }
  const enc = new TextEncoder()
  const dec = new TextDecoder()
  const reader = r.body.getReader()
  const stream = new ReadableStream({
    async start(ctrl) {
      let buf = ''
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream: true })
          let i
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const evento = buf.slice(0, i)
            buf = buf.slice(i + 2)
            for (const linha of evento.split('\n')) {
              if (!linha.startsWith('data:')) continue
              try {
                const d = JSON.parse(linha.slice(5).trim())
                if (d.type === 'response.output_text.delta' && d.delta) ctrl.enqueue(enc.encode(d.delta))
              } catch {}
            }
          }
        }
      } finally {
        ctrl.close()
      }
    },
    cancel() { reader.cancel() },
  })
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}
