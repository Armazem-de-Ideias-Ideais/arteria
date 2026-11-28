-- Funções de gatilho não precisam ser chamáveis pela API.
revoke execute on function public.bump_event_counter() from public, anon, authenticated;
revoke execute on function public.bump_followers() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- Bucket público já serve as imagens pela URL; não precisa permitir listar arquivos.
drop policy if exists "capas: todos veem" on storage.objects;
