-- Funções auxiliares não ficam expostas para quem não está logado
revoke execute on function public.antes_de_criar_usuario(), public.depois_de_criar_usuario() from public, anon, authenticated;
revoke execute on function public.eh_membro(), public.eh_admin() from public, anon;
grant execute on function public.eh_membro(), public.eh_admin() to authenticated;
