-- Existing records (including their history, assignments and documents) stay intact.
-- A real ID wins. Without one, require both parents and a full Egyptian phone number.
create or replace function athar_private.qiyam_family_keys(d jsonb)
returns text[] language sql immutable security invoker set search_path = '' as $$
 with normalized as (
   select regexp_replace(translate(d->>'nationalId','٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'),'[[:space:].()+‎‏-]','','g') nid,
          regexp_replace(lower(translate(d->>'name','أإآٱىة','اااايه')),'[[:space:]ـً-ٰٟ.،,‎‏-]','','g') mother,
          regexp_replace(lower(translate(d->>'father','أإآٱىة','اااايه')),'[[:space:]ـً-ٰٟ.،,‎‏-]','','g') father,
          regexp_replace(translate(coalesce(nullif(trim(d->>'mobile'),''),d->>'whatsapp'),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'),'[[:space:].()+‎‏-]','','g') phone
 )
 select array[
   case when nid ~ '^[23][0-9]{13}$' and nid <> repeat(left(nid,1),14) then nid end,
   case when length(mother)>=5 and length(father)>=5 and phone ~ '^((00)?20|0)?1[0125][0-9]{8}$'
        then mother||'|'||father||'|'||right(phone,10) end
 ] from normalized
$$;
revoke all on function athar_private.qiyam_family_keys(jsonb) from public, anon;
grant execute on function athar_private.qiyam_family_keys(jsonb) to authenticated, service_role;

create or replace function athar_private.qiyam_guard_family()
returns trigger language plpgsql volatile security invoker set search_path = '' as $$
declare
  k text[] := athar_private.qiyam_family_keys(new.data);
  prior text[];
  restoring boolean := false;
begin
  if k[1] is null and k[2] is null then return new; end if;
  if tg_op='UPDATE' then
    if coalesce(new.data->>'archived','false')='true' then return new; end if;
    restoring := coalesce(old.data->>'archived','false')='true';
    prior := athar_private.qiyam_family_keys(old.data);
    -- Permit edits and list transfers of pre-existing copies. A restore must be checked.
    if not restoring and (k = prior or k[1] = prior[1]) then return new; end if;
  end if;
  -- Serialize the short check across devices, including the fallback with no national ID.
  perform pg_advisory_xact_lock(hashtextextended('qiyam-family-identity',0));
  if exists (
    select 1 from public.records r
    cross join lateral (select athar_private.qiyam_family_keys(r.data) keys) f
    where r.kind='family' and r.id<>new.id
      and (tg_op='INSERT' or coalesce(r.data->>'archived','false')<>'true')
      and case when k[1] is not null and f.keys[1] is not null
               then k[1]=f.keys[1] else k[2]=f.keys[2] end
  ) then
    raise exception using errcode='QF001',message='Family already registered';
  end if;
  return new;
end
$$;
revoke all on function athar_private.qiyam_guard_family() from public, anon, authenticated;
create trigger qiyam_guard_family before insert or update of data on public.records
for each row when (new.kind='family') execute function athar_private.qiyam_guard_family();

-- The caller's SELECT policies on both tables still apply. No tokens, URLs or file bytes.
create or replace function public.qiyam_family_documents(family_ids uuid[])
returns table(family_id uuid, files text[]) language sql stable security invoker set search_path = '' as $$
  with wanted as materialized (
    select r.id from public.records r
    where r.kind='family' and r.id=any(family_ids)
      and (select athar_private.perm('documents'))>=2
  )
  select w.id, coalesce(array_agg(split_part(o.name,'/',2) order by o.created_at,o.id)
              filter (where o.name is not null),array[]::text[])
  from wanted w left join storage.objects o
    on o.bucket_id='family-documents' and split_part(o.name,'/',1)=w.id::text
      and o.name ~ '^[^/]+/[^/]+$'
  group by w.id
$$;
revoke all on function public.qiyam_family_documents(uuid[]) from public, anon;
grant execute on function public.qiyam_family_documents(uuid[]) to authenticated;
