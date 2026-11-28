-- Artéria: dados de demonstração (Santa Maria). Lugares públicos reais; artistas, bares e eventos fictícios.
-- Os eventos de exemplo têm is_demo = true. Para escondê-los quando houver eventos reais:
--   update public.events set status = 'hidden' where is_demo;

create or replace function public.refresh_demo() returns void
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  update public.events e set
    starts_at = x.s,
    ends_at = x.s + make_interval(mins => e.demo_dur),
    daily_until = case when e.demo_multi is not null
      then x.s + make_interval(mins => e.demo_dur) + make_interval(days => e.demo_multi) end
  from (
    select id, case when demo_live
      then to_timestamp(floor(extract(epoch from now() - interval '30 minutes') / 900) * 900)
      else ((today + demo_day) + demo_time) at time zone 'America/Sao_Paulo' end as s
    from public.events where is_demo
  ) x
  where e.id = x.id;
end $$;
revoke execute on function public.refresh_demo() from public, anon, authenticated;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
values ('00000000-0000-0000-0000-000000000000', 'a17e0000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'retalho.demo@arteria.armazemdeideias.org',
  extensions.crypt('demo-arteria-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name": "Cia. Retalho", "role": "artist"}'::jsonb,
  now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a17e0000-0000-4000-8000-000000000001', 'a17e0000-0000-4000-8000-000000000001', jsonb_build_object('sub', 'a17e0000-0000-4000-8000-000000000001', 'email', 'retalho.demo@arteria.armazemdeideias.org', 'email_verified', true), 'email', now(), now(), now());
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
values ('00000000-0000-0000-0000-000000000000', 'a17e0000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'armazem.demo@arteria.armazemdeideias.org',
  extensions.crypt('demo-arteria-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"name": "Armazém Sonoro", "role": "venue"}'::jsonb,
  now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a17e0000-0000-4000-8000-000000000002', 'a17e0000-0000-4000-8000-000000000002', jsonb_build_object('sub', 'a17e0000-0000-4000-8000-000000000002', 'email', 'armazem.demo@arteria.armazemdeideias.org', 'email_verified', true), 'email', now(), now(), now());
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('theatro-treze-de-maio','Theatro Treze de Maio','Teatro','Theater','Centro','Praça Saldanha Marinho, s/n',-29.68428,-53.8064,true,'Teatro histórico de 1890 no coração da Praça Saldanha Marinho.','Historic 1890 theater in the heart of Saldanha Marinho Square.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('praca-saldanha-marinho','Praça Saldanha Marinho','Praça','Square','Centro','Centro',-29.6847,-53.807,true,'A praça central da cidade, ponto de encontro de rodas de música e feiras.','The city''s central square, home to music circles and fairs.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('calcadao-salvador-isaia','Calçadão Salvador Isaia','Rua de pedestres','Pedestrian street','Centro','Rua Dr. Bozano',-29.6854,-53.8082,true,'O calçadão do centro, palco de batalhas de rima e artistas de rua.','Downtown pedestrian street, stage for rap battles and street artists.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('vila-belga','Vila Belga','Conjunto histórico','Historic district','Centro','Rua Ernesto Beck',-29.6792,-53.8112,true,'Casas dos ferroviários belgas do início do século XX, hoje patrimônio da cidade.','Early 20th-century Belgian railway workers'' houses, now city heritage.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('parque-itaimbe','Parque Itaimbé','Parque','Park','Centro','Av. Presidente Vargas',-29.6876,-53.8018,true,'Parque linear no centro, com espaço para cinema e eventos ao ar livre.','Linear park downtown with room for outdoor films and events.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('planetario-da-ufsm','Planetário da UFSM','Planetário','Planetarium','Camobi','Campus da UFSM, Camobi',-29.72,-53.7165,true,'Cúpula de projeção no campus da UFSM, com sessões abertas ao público.','Projection dome on the UFSM campus with public sessions.',0,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('cafe-sarau','Café Sarau','Café','Café','Centro','Rua Venâncio Aires, 1200',-29.6866,-53.8106,false,'Café com estante de livros e microfone aberto toda semana.','Café with bookshelves and a weekly open mic.',210,true);
update public.venues set kind='Casa de shows', kind_en='Music venue', neighborhood='Centro', address='Av. Rio Branco, 80', lat=-29.6818, lng=-53.808, bio='Casa de shows num antigo armazém perto da estação. Jazz, rock e humor.', bio_en='Music venue in an old warehouse near the station. Jazz, rock and comedy.', followers_count=540, is_demo=true where owner_id='a17e0000-0000-4000-8000-000000000002';
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('quintal-33','Quintal 33','Bar','Bar','Itararé','Rua Itararé, 33',-29.6755,-53.8009,false,'Bar de quintal com palco pequeno e baile no fim de semana.','Backyard bar with a small stage and weekend dances.',210,true);
insert into public.venues (slug,name,kind,kind_en,neighborhood,address,lat,lng,real_place,bio,bio_en,followers_count,is_demo) values ('galeria-ventania','Galeria Ventania','Galeria','Gallery','Centro','Rua do Acampamento, 410',-29.687,-53.8043,false,'Galeria independente de arte urbana, fotografia e gravura.','Independent gallery for street art, photography and printmaking.',210,true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('regional-chorinho-do-sul','Regional Chorinho do Sul','Grupo de choro','Choro ensemble',array['musica']::text[],412,'Roda de choro que toca na praça há oito anos. Qualquer músico pode sentar e tocar junto.','Choro circle playing in the square for eight years. Any musician can sit in.',true);
update public.artists set kind='Grupo de teatro', kind_en='Theater company', categories=array['teatro']::text[], followers_count=868, bio='Companhia de teatro de Santa Maria que costura histórias de família com humor e memória.', bio_en='Santa Maria theater company stitching family stories with humor and memory.', is_demo=true where owner_id='a17e0000-0000-4000-8000-000000000001';
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('coletivo-cola-na-parede','Coletivo Cola na Parede','Coletivo de arte urbana','Street art collective',array['visuais']::text[],1290,'Lambe-lambe, cartaz e serigrafia. Oficinas abertas e gratuitas pela cidade.','Paste-ups, posters and screen printing. Free open workshops around town.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('sarau-ventania','Sarau Ventania','Sarau','Poetry night',array['literatura']::text[],356,'Microfone aberto para poesia, conto e canção. Toda semana, sempre com novas vozes.','Open mic for poetry, short stories and songs. Every week, always new voices.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('beto-minuano','Beto Minuano','Comediante','Comedian',array['humor']::text[],2140,'Stand-up sobre a vida no interior gaúcho, o chimarrão e o vento minuano.','Stand-up about life in inland Rio Grande do Sul, mate and the cold minuano wind.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('banda-coxilha','Banda Coxilha','Banda','Band',array['musica']::text[],1760,'Rock com milonga e acordeon. Segundo disco saindo em 2027.','Rock meets milonga and accordion. Second album coming in 2027.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('nucleo-trilhos-de-danca','Núcleo Trilhos de Dança','Companhia de dança','Dance company',array['danca']::text[],640,'Dança contemporânea inspirada na memória ferroviária de Santa Maria.','Contemporary dance inspired by Santa Maria''s railway memory.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('cineclube-itaimbe','Cineclube Itaimbé','Cineclube','Film club',array['cinema']::text[],930,'Sessões gratuitas de curtas gaúchos ao ar livre, com conversa depois.','Free outdoor screenings of short films from the south, with a talk afterwards.',true);
insert into public.artists (slug,name,kind,kind_en,categories,followers_count,bio,bio_en,is_demo) values ('batalha-do-calcadao','Batalha do Calçadão','Batalha de rima','Rap battle',array['musica']::text[],3010,'Batalha de MCs semanal no coração da cidade. Chega junto.','Weekly MC battle in the heart of the city. Come through.',true);
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'noite-de-choro-na-praca',null::uuid,'Noite de Choro na Praça','Choro Night in the Square','Roda aberta com músicos da cidade. Traga sua cadeira e, se tocar, seu instrumento.','Open circle with local musicians. Bring a chair and, if you play, your instrument.','musica',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre','cadeirante']::text[],86,28,516,true,0,'20:00',180,false,null
from public.venues v where v.slug='praca-saldanha-marinho';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='noite-de-choro-na-praca' and a.slug='regional-chorinho-do-sul';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'casa-de-vo','a17e0000-0000-4000-8000-000000000001'::uuid,'Casa de Vó','Grandma''s House','Três netas desmontam a casa da avó e encontram cartas que mudam a história da família. Comédia dramática.','Three granddaughters clear out their grandmother''s house and find letters that change the family story. Dramedy.','teatro',v.id,'Santa Maria','RS',now(),now(),'paid',30,array['libras','cadeirante','12']::text[],142,212,1840,true,0,'20:30',90,false,null
from public.venues v where v.slug='theatro-treze-de-maio';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='casa-de-vo' and a.slug='cia-retalho';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'batalha-do-calcadao',null::uuid,'Batalha do Calçadão','Calçadão Rap Battle','Batalha de MCs com inscrição na hora. Tema da semana: a cidade que a gente quer.','MC battle, sign up on the spot. This week''s theme: the city we want.','musica',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre']::text[],204,68,1224,true,0,'00:00',120,true,null
from public.venues v where v.slug='calcadao-salvador-isaia';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='batalha-do-calcadao' and a.slug='batalha-do-calcadao';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'sarau-ventania-microfone-aberto',null::uuid,'Sarau Ventania: microfone aberto','Ventania Open Mic','Leia, cante ou só escute. Inscrições para o microfone até as 19h30.','Read, sing or just listen. Mic sign-ups until 7:30 pm.','literatura',v.id,'Santa Maria','RS',now(),now(),'contrib',0,array['cadeirante']::text[],38,12,228,true,0,'19:00',150,false,null
from public.venues v where v.slug='cafe-sarau';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='sarau-ventania-microfone-aberto' and a.slug='sarau-ventania';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'oficina-de-lambe-lambe',null::uuid,'Oficina de lambe-lambe','Paste-up Poster Workshop','Aprenda a criar e colar cartazes. Material incluso, vagas por ordem de chegada.','Learn to design and paste posters. Materials included, first come first served.','visuais',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre','cadeirante']::text[],47,15,282,true,1,'15:00',180,false,null
from public.venues v where v.slug='calcadao-salvador-isaia';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='oficina-de-lambe-lambe' and a.slug='coletivo-cola-na-parede';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'gaucho-nao-chora','a17e0000-0000-4000-8000-000000000002'::uuid,'Gaúcho Não Chora','Gauchos Don''t Cry','Stand-up sobre frio, chimarrão e a arte de reclamar do tempo.','Stand-up about cold weather, mate and the art of complaining about it.','humor',v.id,'Santa Maria','RS',now(),now(),'paid',25,array['16']::text[],119,88,920,true,1,'21:00',75,false,null
from public.venues v where v.slug='armazem-sonoro';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='gaucho-nao-chora' and a.slug='beto-minuano';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'jam-de-jazz-do-armazem','a17e0000-0000-4000-8000-000000000002'::uuid,'Jam de Jazz do Armazém','Armazém Jazz Jam','Primeira hora com o trio da casa, depois palco aberto.','First hour with the house trio, then open stage.','musica',v.id,'Santa Maria','RS',now(),now(),'paid',15,array['18']::text[],52,37,410,true,1,'21:30',150,false,null
from public.venues v where v.slug='armazem-sonoro';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'feira-da-vila-belga',null::uuid,'Feira da Vila Belga','Vila Belga Fair','Artesanato, comida, discos e música ao vivo entre as casas históricas dos ferroviários.','Crafts, food, records and live music among the historic railway workers'' houses.','festas',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre','cadeirante']::text[],311,103,1866,true,2,'10:00',420,false,null
from public.venues v where v.slug='vila-belga';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'cineclube-no-parque-curtas-do-sul',null::uuid,'Cineclube no Parque: curtas do Sul','Park Film Club: Southern Shorts','Seis curtas gaúchos no telão, com conversa com diretores depois. Leve canga.','Six short films on the big screen, then a talk with the directors. Bring a blanket.','cinema',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre','legenda']::text[],97,32,582,true,2,'19:30',120,false,null
from public.venues v where v.slug='parque-itaimbe';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='cineclube-no-parque-curtas-do-sul' and a.slug='cineclube-itaimbe';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'o-trem-que-sonhava','a17e0000-0000-4000-8000-000000000001'::uuid,'O Trem que Sonhava','The Train That Dreamed','Teatro para crianças sobre um trem que queria conhecer o mar.','Children''s play about a train that wanted to see the sea.','teatro',v.id,'Santa Maria','RS',now(),now(),'paid',20,array['libras','livre']::text[],64,51,640,true,1,'16:00',60,false,null
from public.venues v where v.slug='theatro-treze-de-maio';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='o-trem-que-sonhava' and a.slug='cia-retalho';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'banda-coxilha-ao-vivo',null::uuid,'Banda Coxilha ao vivo','Banda Coxilha Live','Show de lançamento do single "Minuano". Abertura às 21h com DJ Pampa.','Release show for the single "Minuano". Doors at 9 pm with DJ Pampa.','musica',v.id,'Santa Maria','RS',now(),now(),'paid',30,array['18']::text[],158,52,948,true,3,'21:00',120,false,null
from public.venues v where v.slug='quintal-33';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='banda-coxilha-ao-vivo' and a.slug='banda-coxilha';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'trilhos',null::uuid,'Trilhos','Tracks','Espetáculo de dança contemporânea sobre os ferroviários que construíram a cidade.','Contemporary dance piece about the railway workers who built the city.','danca',v.id,'Santa Maria','RS',now(),now(),'paid',40,array['libras','cadeirante','12']::text[],73,24,438,true,5,'20:00',70,false,null
from public.venues v where v.slug='theatro-treze-de-maio';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='trilhos' and a.slug='nucleo-trilhos-de-danca';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'exposicao-cidade-ferrovia',null::uuid,'Exposição "Cidade Ferrovia"','"Railway City" Exhibition','Fotografias e cartazes sobre a memória ferroviária de Santa Maria. Aberta todos os dias, das 10h às 19h.','Photos and posters on Santa Maria''s railway memory. Open daily, 10 am to 7 pm.','visuais',v.id,'Santa Maria','RS',now(),now(),'free',0,array['livre','cadeirante']::text[],129,43,774,true,0,'10:00',540,false,12
from public.venues v where v.slug='galeria-ventania';
insert into public.event_artists (event_id, artist_id) select e.id, a.id from public.events e, public.artists a where e.slug='exposicao-cidade-ferrovia' and a.slug='coletivo-cola-na-parede';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'clube-de-leitura-autoras-gauchas',null::uuid,'Clube de leitura: autoras gaúchas','Book Club: Women Writers of the South','Conversa sobre contos de autoras do Rio Grande do Sul. Não precisa ter lido.','A chat about short stories by women writers from Rio Grande do Sul. No need to have read them.','literatura',v.id,'Santa Maria','RS',now(),now(),'free',0,array['cadeirante']::text[],22,7,132,true,2,'16:00',120,false,null
from public.venues v where v.slug='cafe-sarau';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'ceu-de-verao-no-planetario',null::uuid,'Céu de Verão no Planetário','Summer Sky at the Planetarium','Sessão na cúpula com as constelações do verão no hemisfério sul.','Dome session with the summer constellations of the southern sky.','cinema',v.id,'Santa Maria','RS',now(),now(),'paid',10,array['livre']::text[],61,20,366,true,3,'20:00',50,false,null
from public.venues v where v.slug='planetario-da-ufsm';
insert into public.events (slug,created_by,title,title_en,description,description_en,category,venue_id,city,state,starts_at,ends_at,price_kind,price,access,going_count,saves_count,views,is_demo,demo_day,demo_time,demo_dur,demo_live,demo_multi)
select 'baile-de-forro-pe-de-serra',null::uuid,'Baile de Forró Pé de Serra','Forró Dance Night','Aula para iniciantes às 22h, depois trio ao vivo até as 2h.','Beginners'' class at 10 pm, then a live trio until 2 am.','danca',v.id,'Santa Maria','RS',now(),now(),'paid',20,array['18']::text[],133,44,798,true,2,'22:00',240,false,null
from public.venues v where v.slug='quintal-33';
insert into public.event_views_daily (event_id, day, views)
select e.id, (now() at time zone 'America/Sao_Paulo')::date - g.d, greatest(1, round(e.views * w.f))::int
from public.events e
cross join generate_series(0, 6) as g(d)
join (values (0, .26), (1, .18), (2, .14), (3, .13), (4, .09), (5, .11), (6, .09)) as w(d, f) on w.d = g.d
where e.is_demo and e.created_by is not null;
select public.refresh_demo();
