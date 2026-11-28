# artéria.

**A cultura que corre pela cidade.** Agenda cultural colaborativa: artistas e espaços publicam seus eventos; o público descobre o que acontece hoje, no mapa e por categoria. Começa em Santa Maria (RS), aberta a todo o Brasil, em português e inglês.

## O que já funciona

- **Descobrir**: Hoje / Amanhã / Fim de semana / 7 dias, "Acontecendo agora", filtros por categoria e "só grátis", troca de cidade.
- **Evento**: data, local, como chegar, pôr na agenda (.ics), compartilhar, "Vou" e "Salvar", acessibilidade, artistas.
- **Mapa** real (OpenStreetMap/CARTO) com pontos por categoria e pulso vermelho no que está rolando agora.
- **Busca** por evento, artista, lugar, bairro ou "grátis".
- **Salvos**: "Vou" e "Salvos" (funciona sem login; ao entrar, vai para a conta).
- **Contas** de público, artista e espaço; páginas públicas de artista e espaço; seguir.
- **Publicar evento em 4 passos** com foto opcional (ou capa-cartaz automática), local cadastrado ou avulso no mapa, ingresso por link, acessibilidade, versão em inglês opcional. Editar, cancelar e apagar.
- **Painel do produtor** com visualizações dos últimos 7 dias, salvamentos e "vão".
- Tema claro/escuro, PT/EN, instalável no celular (PWA).

## Tecnologia

Next.js 15 (App Router) · Tailwind CSS · Supabase (Postgres, Auth, Storage, RLS, pg_cron) · Leaflet.

- `supabase/migrations/` — esquema, regras de segurança e dados de demonstração.
- `src/lib/i18n.ts` — todos os textos em PT e EN.
- `src/lib/data.ts` — leituras no servidor.

## Rodar localmente

```bash
npm install
npm run dev        # usa o banco real (variáveis em .env)
```

Sem acesso ao banco, dá para ver a interface com dados de exemplo:

```bash
ARTERIA_FIXTURES=1 NEXT_PUBLIC_FIXTURES=1 npm run dev
```

## Contas de demonstração

Na tela **Entrar**, o quadro "Atalho para a apresentação" entra direto como **Cia. Retalho** (artista) ou **Armazém Sonoro** (espaço). Os eventos de exemplo se renovam sozinhos a cada 15 minutos para sempre haver algo "hoje". Quando houver eventos reais suficientes, esconda os de exemplo no SQL Editor do Supabase:

```sql
update public.events set status = 'hidden' where is_demo;
```

## Publicar (Vercel)

1. Em vercel.com, **Add New → Project**, importe este repositório (as variáveis públicas já estão em `.env`).
2. Em **Settings → Domains**, adicione `arteria.armazemdeideias.org`.
3. No DNS de `armazemdeideias.org`, crie um **CNAME** `arteria` → `cname.vercel-dns.com`.
4. No Supabase (projeto `arteria`), em **Authentication → URL Configuration**, coloque o Site URL `https://arteria.armazemdeideias.org`.
