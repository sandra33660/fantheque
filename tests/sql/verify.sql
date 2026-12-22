grant usage on schema public to authenticated,anon;
grant select,insert,update,delete on all tables in schema public to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
insert into public.fics(id,titre,total,lus) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Test',2,1);
select public.lire_chapitre('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select public.lire_chapitre('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
do $$
begin
 if (select lus from public.fics)<>2 or (select liste from public.fics)<>'finies' or (select count(*) from public.lectures)<>1 then raise exception 'Progression/journal incohérents';end if;
end $$;

select public.restaurer_sauvegarde(
 '11111111-1111-4111-8111-111111111111',
 '[{"id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","titre":"Import","auteur":"A","fandom":"HP","ship":"S/H","plateforme":"AO3","statut":"Complète","lien":"https://archiveofourown.org/works/12","lus":1,"total":3,"note":5,"tags":["romance"],"note_perso":"texte","liste":"encours","resume":"r","mots":123,"sources":["ao3:12"],"suivi":true}]',
 '[{"fic_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","extrait":"souvenir"}]',
 '[{"fic_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","jour":"2026-01-01","chapitres":2}]'
);
do $$
begin
 if not exists(select 1 from public.fics where titre='Import' and lus=1 and note=5 and note_perso='texte' and suivi and sources='{ao3:12}') or
    (select count(*) from public.moments)<>1 or (select count(*) from public.lectures)<>2 then raise exception 'Restauration incomplète';end if;
 begin
   perform public.restaurer_sauvegarde('11111111-1111-4111-8111-111111111111',
   '[{"id":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","titre":"Annulée","auteur":"","fandom":"","ship":"","plateforme":"","statut":"Complète","lien":"","lus":0,"total":1,"note":null,"tags":[],"note_perso":"","liste":"alire","resume":"","mots":null,"sources":[]}]',
   '[{"fic_id":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","extrait":"absent"}]','[]');
   raise exception 'La restauration invalide aurait dû échouer';
 exception when others then
   if sqlerrm<>'Fiche inconnue' then raise;end if;
 end;
 if exists(select 1 from public.fics where titre='Annulée') then raise exception 'Transaction non atomique';end if;
end $$;

select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$
begin
 if exists(select 1 from public.fics) or exists(select 1 from public.moments) or exists(select 1 from public.lectures) then raise exception 'Données d’un autre compte exposées';end if;
 perform public.lire_chapitre('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
 begin
   insert into public.moments(fic_id,extrait) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','invalide');
   raise exception 'Référence intercompte non bloquée';
 exception when insufficient_privilege then null;
 end;
 begin
   perform public.restaurer_sauvegarde('11111111-1111-4111-8111-111111111111','[]','[]','[]');
   raise exception 'Compte invalide accepté';
 exception when others then if sqlerrm<>'Compte changé' then raise;end if;
 end;
end $$;
reset role;
select 'Migration et transactions OK' as resultat;
