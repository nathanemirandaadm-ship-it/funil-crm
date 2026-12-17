'use client'
import { useEffect } from 'react'
import { MARKUP } from './markup'
import { createClient } from '@/lib/supabase/client'

export default function CrmApp({ me, admin }: { me: string; admin: boolean }) {
  useEffect(() => {
    let stop: (() => void) | undefined
    import('./crm-app').then((m) => {
      stop = m.start(createClient(), me, admin) as (() => void) | undefined
    })
    return () => stop?.()
  }, [me, admin])
  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />
}
