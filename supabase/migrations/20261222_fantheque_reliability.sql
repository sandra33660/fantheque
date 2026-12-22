-- Exécuter AVANT la mise en ligne du frontend. Aucun changement de données
-- existantes (pas de suppression). Les RPC exécutent sous les droits de
-- l'utilisateur; la transaction est annulée entièrement en cas d'erreur.
begin;
alter table public.fics add column if not exists suivi boolean not null default false;
create or replace function public.lire_chapitre(p_fic_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  update public.fics
    set lus = lus + 1,
        liste = case when lus+1 >= total then 'finies'
                     when liste = 'alire' then 'encours' else liste end
    where id=p_fic_id and user_id=auth.uid() and lus<total;
  if found then
    insert into public.lectures(fic_id,user_id) values(p_fic_id,auth.uid());
  end if;
end; $$;
revoke all on function public.lire_chapitre(uuid) from public, anon;
grant execute on function public.lire_chapitre(uuid) to authenticated;

create or replace function public.restaurer_sauvegarde(
  p_user_id uuid, p_fics jsonb, p_moments jsonb, p_lectures jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare row_data jsonb; target_id uuid;
begin
  if auth.uid() is null or auth.uid() is distinct from p_user_id then raise exception 'Compte changé'; end if;
  if jsonb_typeof(p_fics) is distinct from 'array' or jsonb_typeof(p_moments) is distinct from 'array' or jsonb_typeof(p_lectures) is distinct from 'array' then raise exception 'Format invalide'; end if;
  for row_data in select value from jsonb_array_elements(p_fics) loop
    insert into public.fics(id,user_id,titre,auteur,fandom,ship,plateforme,statut,lien,lus,total,note,tags,note_perso,liste,resume,mots,sources,created_at,updated_at,suivi)
    values ((row_data->>'id')::uuid,auth.uid(),row_data->>'titre',row_data->>'auteur',row_data->>'fandom',row_data->>'ship',row_data->>'plateforme',row_data->>'statut',row_data->>'lien',
      (row_data->>'lus')::int,(row_data->>'total')::int,(row_data->>'note')::int,array(select jsonb_array_elements_text(row_data->'tags')),row_data->>'note_perso',row_data->>'liste',row_data->>'resume',(row_data->>'mots')::int,array(select jsonb_array_elements_text(row_data->'sources')),
      coalesce((row_data->>'created_at')::timestamptz,now()),coalesce((row_data->>'updated_at')::timestamptz,now()),coalesce((row_data->>'suivi')::boolean,false));
  end loop;
  for row_data in select value from jsonb_array_elements(p_moments) loop
    target_id := (row_data->>'fic_id')::uuid;
    if not exists(select 1 from public.fics where id=target_id and user_id=auth.uid()) then raise exception 'Fiche inconnue'; end if;
    insert into public.moments(user_id,fic_id,extrait,created_at) values(auth.uid(),target_id,row_data->>'extrait',coalesce((row_data->>'created_at')::timestamptz,now()));
  end loop;
  for row_data in select value from jsonb_array_elements(p_lectures) loop
    target_id := (row_data->>'fic_id')::uuid;
    if target_id is not null and not exists(select 1 from public.fics where id=target_id and user_id=auth.uid()) then raise exception 'Fiche inconnue'; end if;
    insert into public.lectures(user_id,fic_id,jour,chapitres) values(auth.uid(),target_id,(row_data->>'jour')::date,(row_data->>'chapitres')::int);
  end loop;
end; $$;
revoke all on function public.restaurer_sauvegarde(uuid,jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.restaurer_sauvegarde(uuid,jsonb,jsonb,jsonb) to authenticated;

-- Renforce aussi la cohérence des références pour les accès directs.
drop policy if exists "moments : propriétaire uniquement" on public.moments;
create policy "moments : propriétaire uniquement" on public.moments
 for all to authenticated
 using (auth.uid()=user_id)
 with check (auth.uid()=user_id and exists(select 1 from public.fics f where f.id=fic_id and f.user_id=auth.uid()));
drop policy if exists "lectures : propriétaire uniquement" on public.lectures;
create policy "lectures : propriétaire uniquement" on public.lectures
 for all to authenticated
 using (auth.uid()=user_id)
 with check (auth.uid()=user_id and (fic_id is null or exists(select 1 from public.fics f where f.id=fic_id and f.user_id=auth.uid())));
commit;
