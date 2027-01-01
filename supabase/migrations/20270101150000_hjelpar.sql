-- Hjelparen på imstord.no: tekstbitar frå sida, med embeddings for søk etter meining (RAG)
create extension if not exists vector with schema extensions;

create table public.hjelpar_bitar (
  hash text primary key,              -- fingeravtrykk av teksten: endra tekst = ny bit
  side text not null,                 -- filnamn, t.d. vlanknappen.html ('' er framsida)
  tittel text not null,
  overskrift text not null,
  tekst text not null,
  embedding extensions.vector(1536) not null  -- openai/text-embedding-3-small
);
create table public.hjelpar_status (
  id boolean primary key default true check (id),
  sjekka timestamptz not null default '-infinity'
);
insert into public.hjelpar_status default values;

-- RLS på og ingen reglar: berre edge-funksjonen (service_role) kjem til
alter table public.hjelpar_bitar enable row level security;
alter table public.hjelpar_status enable row level security;

-- Dei bitane som liknar mest på spørsmålet, pluss dei to beste frå sida brukaren står på
create function public.hjelpar_sok(sporsmal extensions.vector(1536), paa_side text, tal int default 8)
returns table (side text, tittel text, overskrift text, tekst text, likskap float)
language sql stable set search_path = '' as $$
  with alle as (
    select b.hash, b.side, b.tittel, b.overskrift, b.tekst,
           1 - (b.embedding operator(extensions.<=>) sporsmal) as likskap
    from public.hjelpar_bitar b
  ), valde as (
    (select * from alle order by likskap desc limit tal)
    union
    (select * from alle a where a.side = paa_side order by likskap desc limit 2)
  )
  select v.side, v.tittel, v.overskrift, v.tekst, v.likskap from valde v order by v.likskap desc;
$$;

-- Sann høgst kvart tiande minutt. Då sjekkar funksjonen om innhaldet på sida er endra.
create function public.hjelpar_skal_sjekke() returns boolean
language sql set search_path = '' as $$
  with u as (update public.hjelpar_status set sjekka = now() where sjekka < now() - interval '10 minutes' returning 1)
  select exists (select 1 from u);
$$;

-- Slettar bitar som ikkje finst på sida lenger, og svarar med dei som manglar
create function public.hjelpar_manglar(hashar text[]) returns setof text
language plpgsql set search_path = '' as $$
begin
  if coalesce(array_length(hashar, 1), 0) < 50 then raise exception 'Mistenkjeleg kort indeks'; end if;
  delete from public.hjelpar_bitar where not (hash = any (hashar));
  return query select h from unnest(hashar) h where not exists (select 1 from public.hjelpar_bitar b where b.hash = h);
end $$;

revoke execute on function public.hjelpar_sok(extensions.vector, text, int), public.hjelpar_skal_sjekke(), public.hjelpar_manglar(text[]) from public, anon, authenticated;
grant execute on function public.hjelpar_sok(extensions.vector, text, int), public.hjelpar_skal_sjekke(), public.hjelpar_manglar(text[]) to service_role;
