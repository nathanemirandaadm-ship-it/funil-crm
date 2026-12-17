import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import CrmApp from './crm/CrmApp'
import AuthCard from '@/components/AuthCard'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const sb = await createClient()
  const { data } = await sb.auth.getClaims()
  const claims = data?.claims
  if (!claims) redirect('/login')
  if (claims.aal !== 'aal2') redirect('/mfa')
  const { data: membro } = await sb.from('membros').select('papel').eq('id', claims.sub).maybeSingle()
  if (!membro) {
    return (
      <AuthCard title="Sem acesso">
        <p>Sua conta ainda não faz parte da equipe deste CRM.</p>
        <p className="small"><a className="link" href="/sair">Sair</a></p>
      </AuthCard>
    )
  }
  return <CrmApp me={claims.sub} admin={membro.papel === 'admin'} />
}
