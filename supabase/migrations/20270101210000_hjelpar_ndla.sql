-- Hjelparen får NDLA-artiklar i tillegg til imstord.no. NDLA-bitane har heile adressa i «side».
-- Søk i kvar kjelde for seg, så NDLA (dobbelt så mange bitar) ikkje fortrengjer sidene på imstord.no:
-- «tal» bitar frå imstord.no, halvparten så mange frå NDLA, og dei to beste frå sida brukaren står på.
create or replace function public.hjelpar_sok(sporsmal extensions.vector(1536), paa_side text, tal int default 8)
returns table (side text, tittel text, overskrift text, tekst text, likskap float)
language sql stable set search_path = '' as $$
  with alle as (
    select b.hash, b.side, b.tittel, b.overskrift, b.tekst,
           1 - (b.embedding operator(extensions.<=>) sporsmal) as likskap
    from public.hjelpar_bitar b
  ), valde as (
    (select * from alle a where a.side not like 'https://%' order by likskap desc limit tal)
    union
    (select * from alle a where a.side like 'https://ndla.no/%' order by likskap desc limit (tal + 1) / 2)
    union
    (select * from alle a where a.side = paa_side order by likskap desc limit 2)
  )
  select v.side, v.tittel, v.overskrift, v.tekst, v.likskap from valde v order by v.likskap desc;
$$;
