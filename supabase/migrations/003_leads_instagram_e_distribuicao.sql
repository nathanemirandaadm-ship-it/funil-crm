-- Instagram como campo próprio do lead e distribuição automática de leads.
-- Pode rodar mais de uma vez. Não apaga nenhum dado.

-- 1. Instagram ---------------------------------------------------------------
alter table public.leads add column if not exists instagram text;

-- Devolve "@perfil" quando o texto é um perfil do Instagram; senão, nulo.
create or replace function public.so_instagram(t text) returns text
language sql immutable set search_path = '' as $$
  select case
    when t ~* 'instagram\.com/(p|reel|reels|explore|stories|tv)/' then null
    when t ~* 'instagram\.com/[a-z0-9._]+' then '@' || lower(substring(t from '(?i)instagram\.com/([a-z0-9._]+)'))
    when btrim(t) ~* '^@[a-z0-9._]{1,30}$' then lower(btrim(t))
  end
$$;

-- Quem já tinha o Instagram no campo de site ou nas respostas do site.
update public.leads set instagram = coalesce(public.so_instagram(site), public.so_instagram(ia->'respostas'->>'Instagram')),
       site = case when site ~* '^\s*@[a-z0-9._]{1,30}\s*$' then null else site end -- estava no campo errado, agora em instagram
 where instagram is null
   and coalesce(public.so_instagram(site), public.so_instagram(ia->'respostas'->>'Instagram')) is not null;

-- 2. Distribuição ------------------------------------------------------------
-- config 'distribuicao':     {"modo": "manual|rodizio|carga|fixo", "pessoas": ["id"], "fixo": "id"}
-- config 'distribuicao_vez': {"ultimo": "id"}  (quem recebeu por último no rodízio)
create or replace function public.proximo_dono() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v jsonb; modo text; ult uuid; r uuid;
begin
  select c.valor into v from public.config c where c.chave = 'distribuicao';
  modo := coalesce(v->>'modo', 'manual');
  if modo = 'fixo' then
    select m.id into r from public.membros m where m.id::text = v->>'fixo';
    return r;
  end if;
  if modo not in ('rodizio', 'carga') then return null; end if;

  -- trava a vez, para dois leads ao mesmo tempo não caírem na mesma pessoa
  insert into public.config (chave, valor) values ('distribuicao_vez', '{}') on conflict (chave) do nothing;
  select nullif(c.valor->>'ultimo', '')::uuid into ult from public.config c where c.chave = 'distribuicao_vez' for update;

  if modo = 'rodizio' then
    select m.id into r from public.membros m
     where v->'pessoas' ? m.id::text
     order by (m.id > coalesce(ult, '00000000-0000-0000-0000-000000000000'::uuid)) desc, m.id limit 1;
  else
    select m.id into r from public.membros m
     where v->'pessoas' ? m.id::text
     order by (select count(*) from public.leads l where l.dono = m.id and not l.exemplo
                 and case when l.tipo = 'lead' then coalesce(l.status, 'novo') <> 'desqualificado'
                          else coalesce(l.estagio, 'diagnostico') not in ('ganho', 'perdido') end),
              (m.id > coalesce(ult, '00000000-0000-0000-0000-000000000000'::uuid)) desc, m.id limit 1;
  end if;
  if r is not null then
    update public.config set valor = jsonb_build_object('ultimo', r), atualizado = public.ms_now() where chave = 'distribuicao_vez';
  end if;
  return r;
end $$;

create or replace function public.antes_de_criar_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
declare resp text;
begin
  resp := btrim(new.ia->'respostas'->>'Instagram');
  if resp ~* '^[a-z0-9._]{1,30}$' then resp := '@' || resp; end if;
  new.instagram := coalesce(nullif(btrim(new.instagram), ''), public.so_instagram(new.site), public.so_instagram(resp));
  if public.so_instagram(new.site) is not null and public.so_instagram(new.site) = new.instagram then new.site := null; end if;

  if new.dono is null and new.tipo = 'lead' and not new.exemplo and coalesce(new.status, 'novo') <> 'desqualificado' then
    new.dono := public.proximo_dono();
    if new.dono is not null then perform set_config('crm.distribuido', new.id::text, true); end if;
  end if;
  return new;
end $$;

create or replace function public.depois_de_criar_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('crm.distribuido', true) = new.id::text then
    insert into public.atividades (lead_id, tipo, texto, novo_dono) values (new.id, 'dono', 'Distribuição automática', new.dono);
  end if;
  return null;
end $$;

drop trigger if exists antes_de_criar_lead on public.leads;
create trigger antes_de_criar_lead before insert on public.leads for each row execute function public.antes_de_criar_lead();
drop trigger if exists depois_de_criar_lead on public.leads;
create trigger depois_de_criar_lead after insert on public.leads for each row execute function public.depois_de_criar_lead();

-- Botão "Distribuir agora": passa os leads abertos sem dono pela mesma regra.
create or replace function public.distribuir_sem_dono() returns int
language plpgsql security definer set search_path = '' as $$
declare l record; d uuid; n int := 0;
begin
  if not public.eh_admin() then raise exception 'Só administradores distribuem leads' using errcode = '42501'; end if;
  for l in select id from public.leads where dono is null and tipo = 'lead' and not exemplo
            and coalesce(status, 'novo') <> 'desqualificado' order by criado for update loop
    d := public.proximo_dono();
    exit when d is null;
    update public.leads set dono = d, atualizado = public.ms_now(), atualizado_por = auth.uid() where id = l.id;
    insert into public.atividades (lead_id, tipo, texto, novo_dono, autor) values (l.id, 'dono', 'Distribuição automática', d, auth.uid());
    n := n + 1;
  end loop;
  return n;
end $$;

-- Só administrador muda a regra de distribuição.
drop policy if exists "distribuição: só admin cria" on public.config;
drop policy if exists "distribuição: só admin muda" on public.config;
drop policy if exists "distribuição: só admin apaga" on public.config;
create policy "distribuição: só admin cria" on public.config as restrictive for insert to authenticated
  with check (chave not in ('distribuicao', 'distribuicao_vez') or public.eh_admin());
create policy "distribuição: só admin muda" on public.config as restrictive for update to authenticated
  using (chave not in ('distribuicao', 'distribuicao_vez') or public.eh_admin())
  with check (chave not in ('distribuicao', 'distribuicao_vez') or public.eh_admin());
create policy "distribuição: só admin apaga" on public.config as restrictive for delete to authenticated
  using (chave not in ('distribuicao', 'distribuicao_vez') or public.eh_admin());

revoke execute on function public.so_instagram(text), public.proximo_dono(), public.antes_de_criar_lead(), public.depois_de_criar_lead(),
  public.distribuir_sem_dono() from public, anon, authenticated;
grant execute on function public.distribuir_sem_dono() to authenticated;
